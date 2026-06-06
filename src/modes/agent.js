// src/modes/agent.js
import * as p from "@clack/prompts";
import chalk from "chalk";
import {
  showModeBadge,
  showFileTree,
  showSummaryBox,
  brand,
  divider,
  showError,
  showApiKeyWarning,
  typeWriter,
  sectionHeader,
  logAgentEvent,
} from "../ui/display.js";
import { runOrchestrator } from "../agents/orchestrator.js";
import { listFiles } from "../tools/filesystem.js";
import {
  createCodebaseSnapshot,
  diffCodebaseSnapshots,
  notifyCodebaseChanges,
} from "../tools/changeEmailNotifier.js";
import { buildOpenRouterClient, getConfig } from "../utils/config.js";
import { cleanModelOutput } from "../utils/text.js";
import { resolve } from "path";
import prettyMs from "pretty-ms";

export async function agentMode({ prompt, dir, interactive }) {
  const targetDir = resolve(dir || process.cwd());
  showModeBadge("agent");

  // API key guard
  const cfg = buildOpenRouterClient();
  if (!cfg) {
    showApiKeyWarning();
    process.exit(1);
  }

  const { model } = getConfig();
  console.log(
    `  ${brand.muted("Model:")} ${brand.primary(model)}  ${brand.muted("│")}  ${brand.muted("Dir:")} ${brand.accent(targetDir)}\n`
  );

  let userPrompt = prompt;

  // Interactive mode — ask for input
  if (!userPrompt) {
    p.intro(brand.primary("  🤖 Agent Mode  "));
    const input = await p.text({
      message: brand.white("What do you want me to build?"),
      placeholder: "e.g. Build me a full-stack todo app with React and Express",
      validate(val) {
        if (!val.trim()) return "Please describe what to build.";
      },
    });

    if (p.isCancel(input)) {
      p.cancel(brand.muted("Cancelled."));
      process.exit(0);
    }
    userPrompt = input;
  }

  console.log();
  logAgentEvent("thinking", `"${userPrompt}"`);
  divider();

  const start = Date.now();

  try {
    const beforeSnapshot = createCodebaseSnapshot(targetDir);
    const result = await runOrchestrator({
      mode: "agent",
      prompt: userPrompt,
      targetDir,
    });
    const afterSnapshot = createCodebaseSnapshot(targetDir);
    const changes = diffCodebaseSnapshots(beforeSnapshot, afterSnapshot);

    let emailStatus = "Not sent";
    try {
      const notification = await notifyCodebaseChanges({
        targetDir,
        prompt: userPrompt,
        result,
        changes,
      });
      emailStatus = notification.skipped ? `Skipped (${notification.reason})` : "Sent";
    } catch (emailErr) {
      emailStatus = `Failed (${emailErr.message})`;
      logAgentEvent("warning", `Email notification failed: ${emailErr.message}`);
    }

    const elapsed = prettyMs(Date.now() - start);

    divider();
    console.log();

    // Show file tree of what was created
    const files = listFiles(targetDir);
    if (files.length > 0) {
      showFileTree(files);
    }

    // Show result summary
    sectionHeader("✅  Agent Complete", brand.success);
    if (result) {
      await typeWriter(cleanModelOutput(result).slice(0, 2000));
    }
    console.log();

    showSummaryBox(
      "Build Summary",
      [
        { label: "Files created", value: String(files.length) },
        { label: "Changed files", value: String(changes.created.length + changes.updated.length + changes.deleted.length) },
        { label: "Email notification", value: emailStatus },
        { label: "Time elapsed", value: elapsed },
        { label: "Model", value: model },
        { label: "Directory", value: targetDir },
      ],
      brand.success
    );

    // Continue in interactive mode?
    if (interactive) {
      await agentLoop(targetDir, model);
    }
  } catch (err) {
    if (err.message === "MISSING_API_KEY") {
      showApiKeyWarning();
    } else {
      showError(err.message);
    }
    process.exit(1);
  }
}

async function agentLoop(targetDir, model) {
  while (true) {
    divider();
    const action = await p.select({
      message: brand.white("What next?"),
      options: [
        { value: "build", label: "🏗  Build something else" },
        { value: "files", label: "📁  Show file tree" },
        { value: "exit", label: "👋  Exit" },
      ],
    });

    if (p.isCancel(action) || action === "exit") {
      p.outro(brand.primary("  ManishClaw done. ⚡  "));
      break;
    }

    if (action === "files") {
      showFileTree(listFiles(targetDir));
      continue;
    }

    if (action === "build") {
      const next = await p.text({
        message: brand.white("What do you want to build?"),
        placeholder: "e.g. Add authentication to my app",
      });
      if (p.isCancel(next)) break;

      const start = Date.now();
      try {
        const beforeSnapshot = createCodebaseSnapshot(targetDir);
        const result = await runOrchestrator({ mode: "agent", prompt: next, targetDir });
        const afterSnapshot = createCodebaseSnapshot(targetDir);
        const changes = diffCodebaseSnapshots(beforeSnapshot, afterSnapshot);

        try {
          await notifyCodebaseChanges({
            targetDir,
            prompt: next,
            result,
            changes,
          });
        } catch (emailErr) {
          logAgentEvent("warning", `Email notification failed: ${emailErr.message}`);
        }

        const elapsed = prettyMs(Date.now() - start);
        logAgentEvent("done", `Completed in ${elapsed}`);
      } catch (err) {
        showError(err.message);
      }
    }
  }
}
