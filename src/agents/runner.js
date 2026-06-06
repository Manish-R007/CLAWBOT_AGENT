// src/agents/runner.js
/**
 * ManishClaw Agent Runner
 *
 * Uses the @openai/agents SDK with OpenRouter as the backend.
 * The SDK is OpenAI-compatible so we pass a custom openaiClient
 * pointing at https://openrouter.ai/api/v1
 *
 * Multi-agent handoff pattern:
 *   Orchestrator → (routes to) → AgentMode | AskMode | PlanMode
 *                                    ↓
 *                             Sub-specialist agents
 *                             (ArchitectAgent, CoderAgent,
 *                              ReviewAgent, VulnAgent, etc.)
 */

import OpenAI from "openai";
import { buildOpenRouterClient, getConfig } from "../utils/config.js";
import {
  logAgentEvent,
  createSpinner,
  brand,
  divider,
  showError,
} from "../ui/display.js";

// ─── Low-level chat completion (direct OpenRouter call) ────────────────────────
// We use this as the foundation since @openai/agents may need patching
// for OpenRouter. This gives us full control.

export async function runAgentLoop({
  systemPrompt,
  userMessage,
  tools = [],
  onToolCall,
  onHandoff,
  agentName = "Agent",
  spinnerType = "default",
  maxIterations = 20,
}) {
  const cfg = buildOpenRouterClient();
  if (!cfg) {
    throw new Error("MISSING_API_KEY");
  }

  const { client, model } = cfg;
  const spinner = createSpinner(`${agentName} is thinking...`, spinnerType);
  spinner.start();

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userMessage },
  ];

  // Build OpenAI-format tool definitions
  const openaiTools = tools.map((t) => ({
    type: "function",
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));

  let finalResponse = "";
  let iterations = 0;

  while (iterations < maxIterations) {
    iterations++;

    let response;
    try {
      response = await client.chat.completions.create({
        model,
        messages,
        tools: openaiTools.length > 0 ? openaiTools : undefined,
        tool_choice: openaiTools.length > 0 ? "auto" : undefined,
        max_tokens: 4096,
        temperature: 0.3,
      });
    } catch (err) {
      spinner.fail(brand.error(`${agentName} failed`));
      throw err;
    }

    const choice = response.choices[0];
    const msg = choice.message;

    // Add assistant message to history
    messages.push(msg);

    // ── Text response (no tool calls) ──────────────────────────────────────
    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      spinner.succeed(brand.success(`${agentName} completed`));
      finalResponse = msg.content || "";
      break;
    }

    // ── Tool calls ─────────────────────────────────────────────────────────
    spinner.text = brand.muted(`${agentName} is working...`);

    const toolResults = [];
    for (const toolCall of msg.tool_calls) {
      const fnName = toolCall.function.name;
      let fnArgs;
      try {
        fnArgs = JSON.parse(toolCall.function.arguments || "{}");
      } catch {
        fnArgs = {};
      }

      // Check for handoff tool
      if (fnName.startsWith("handoff_to_")) {
        const targetAgent = fnName.replace("handoff_to_", "");
        spinner.stop();
        logAgentEvent("handoff", `${agentName} → ${targetAgent}`);
        if (onHandoff) {
          const handoffResult = await onHandoff(targetAgent, fnArgs);
          toolResults.push({
            tool_call_id: toolCall.id,
            role: "tool",
            content: handoffResult || `Handed off to ${targetAgent}`,
          });
        }
        spinner.start();
        continue;
      }

      // Regular tool
      spinner.stop();
      logAgentEvent("tool", `${fnName}(${JSON.stringify(fnArgs).slice(0, 80)})`);
      spinner.start();

      const tool = tools.find((t) => t.name === fnName);
      let result;
      if (tool && tool.execute) {
        try {
          result = await tool.execute(fnArgs);
          if (onToolCall) onToolCall(fnName, fnArgs, result);
        } catch (e) {
          result = JSON.stringify({ error: e.message });
        }
      } else {
        result = JSON.stringify({ error: `Tool "${fnName}" not found` });
      }

      toolResults.push({
        tool_call_id: toolCall.id,
        role: "tool",
        content: typeof result === "string" ? result : JSON.stringify(result),
      });
    }

    // Add all tool results to messages
    messages.push(...toolResults);

    // If there were tool calls the finish_reason is "tool_calls" — keep looping.
    // Only break on explicit "stop" without tool_calls (handled at top of loop).
  }

  if (iterations >= maxIterations) {
    spinner.warn(brand.warning("Max iterations reached"));
  }

  return finalResponse;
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
  } catch (err) {
    spinner.fail("Orchestrator failed");
    return { mode: context.defaultMode || "agent", subAgent: "coder", intent: input };
  }
}