// src/agents/runner.js
/**
 * ManishClaw Agent Runner
 *
 * SDK-native agent runtime using:
 * - OpenAI Agents SDK Agent/run
 * - OpenRouter through OpenAI-compatible Chat Completions
 * - Custom Streamable HTTP MCP servers for filesystem and email tools
 * - Human approval inside the MCP server before sensitive actions
 */

import { buildOpenRouterClient } from "../utils/config.js";
import { createSdkAgentRuntime } from "./sdkRuntime.js";
import { createSpinner, brand, logAgentEvent } from "../ui/display.js";
import { cleanModelOutput } from "../utils/text.js";

const TRANSIENT_ERROR_PATTERNS = [
  "ECONNRESET",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "UND_ERR",
  "socket hang up",
  "terminated",
  "fetch failed",
];

function isTransientConnectionError(error) {
  const text = `${error?.code || ""} ${error?.message || ""} ${error?.cause?.code || ""} ${error?.cause?.message || ""}`;
  return TRANSIENT_ERROR_PATTERNS.some((pattern) =>
    text.toLowerCase().includes(pattern.toLowerCase())
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runAgentLoop({
  systemPrompt,
  userMessage,
  targetDir,
  includeEmailTools = false,
  agentName = "Agent",
  spinnerType = "default",
  maxIterations = 20,
  handoffs = [],
  maxRetries = 2,
}) {
  const spinner = createSpinner(`${agentName} is thinking...`, spinnerType);
  spinner.start();

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    let runtime;
    let startedOutput = false;
    let streamedOutput = "";

    try {
      runtime = await createSdkAgentRuntime({
        agentName,
        instructions: systemPrompt,
        targetDir,
        includeEmailTools,
        handoffs,
      });

      const result = await runtime.run(userMessage, {
        stream: true,
        maxTurns: maxIterations,
      });

      spinner.text = brand.muted(`${agentName} is streaming...`);

      for await (const chunk of result.toTextStream()) {
        streamedOutput += chunk;
      }

      await result.completed;

      const displayOutput = cleanModelOutput(streamedOutput);
      if (displayOutput) {
        spinner.stop();
        process.stdout.write(brand.muted(`${agentName}: `));
        process.stdout.write(displayOutput);
        process.stdout.write("\n");
        startedOutput = true;
      } else {
        spinner.stop();
      }
      spinner.succeed(brand.success(`${agentName} completed`));

      if (typeof result.finalOutput === "string") return cleanModelOutput(result.finalOutput);
      if (typeof result.finalOutput === "undefined") return "";
      return cleanModelOutput(JSON.stringify(result.finalOutput));
    } catch (err) {
      const canRetry =
        !startedOutput &&
        attempt < maxRetries &&
        isTransientConnectionError(err);

      if (!canRetry) {
        spinner.fail(brand.error(`${agentName} failed`));
        throw err;
      }

      spinner.stop();
      logAgentEvent(
        "warning",
        `${agentName} connection dropped (${err.code || err.message}). Retrying ${attempt + 1}/${maxRetries}...`
      );
      spinner.start();
      await sleep(800 * (attempt + 1));
    } finally {
      if (runtime) await runtime.close();
    }
  }
}

// ─── Orchestrator: routes user intent to the right agent ──────────────────────
export async function orchestrate(input, context) {
  const cfg = buildOpenRouterClient();
  if (!cfg) throw new Error("MISSING_API_KEY");

  const { client, model } = cfg;

  const spinner = createSpinner("Orchestrator routing your request...", "think");
  spinner.start();

  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content: `You are the ManishClaw Orchestrator. Analyze the user's request and determine which mode and sub-agent should handle it.

Return ONLY a JSON object with:
{
  "mode": "agent" | "ask" | "plan",
  "subAgent": "architect" | "coder" | "reviewer" | "vuln_scanner" | "explainer" | "planner",
  "intent": "brief description of intent",
  "priority": "files_to_create" | "files_to_read" | "analyze" | "explain" | "plan"
}

Mode routing rules:
- agent: building apps, creating projects, file operations, coding tasks
- ask: explaining code, answering questions, clarifying concepts
- plan: feature planning, code review, vulnerability scanning, architecture review`,
        },
        { role: "user", content: input },
      ],
      max_tokens: 256,
      temperature: 0,
    });

    spinner.stop();
    const text = response.choices[0].message.content.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return { mode: context.defaultMode || "agent", subAgent: "coder", intent: input };
  } catch {
    spinner.fail("Orchestrator failed");
    return { mode: context.defaultMode || "agent", subAgent: "coder", intent: input };
  }
}
