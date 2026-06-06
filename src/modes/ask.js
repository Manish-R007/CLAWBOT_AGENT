// src/modes/ask.js
import * as p from "@clack/prompts";
import {
  showModeBadge,
  brand,
  divider,
  sectionHeader,
  showError,
  showApiKeyWarning,
  typeWriter,
  showSummaryBox,
  logAgentEvent,
} from "../ui/display.js";
import { runOrchestrator } from "../agents/orchestrator.js";
import { buildOpenRouterClient, getConfig } from "../utils/config.js";
import { cleanModelOutput } from "../utils/text.js";
import { resolve, relative } from "path";
import { existsSync } from "fs";
import prettyMs from "pretty-ms";

export async function askMode({ question, file, dir, interactive }) {
  const targetDir = resolve(dir || process.cwd());
  showModeBadge("ask");

  const cfg = buildOpenRouterClient();
  if (!cfg) {
    showApiKeyWarning();
    process.exit(1);
  }

  const { model } = getConfig();
  let fileContext = "";

  if (file) {
    const fullPath = resolve(targetDir, file);
    if (!existsSync(fullPath)) {
      showError(`File not found: ${file}`);
      process.exit(1);
    }
    fileContext = relative(targetDir, fullPath);
    console.log(`  ${brand.muted("File:")} ${brand.accent(fileContext)}`);
  }

  console.log(
    `  ${brand.muted("Model:")} ${brand.primary(model)}  ${brand.muted("│")}  ${brand.muted("Dir:")} ${brand.accent(targetDir)}\n`
  );

  let userQuestion = question;

  if (!userQuestion) {
    p.intro(brand.success("  💬 Ask Mode  "));
    const input = await p.text({
      message: brand.white("What do you want to know?"),
      placeholder: "e.g. Explain how the authentication middleware works",
      validate(val) {
        if (!val.trim()) return "Please enter a question.";
      },
    });
    if (p.isCancel(input)) {
      p.cancel(brand.muted("Cancelled."));
      process.exit(0);
    }
    userQuestion = input;
  }

  console.log();
  logAgentEvent("thinking", `"${userQuestion}"`);
  divider();

  const start = Date.now();

  try {
    const result = await runOrchestrator({
      mode: "ask",
      prompt: userQuestion,
      targetDir,
      options: { file: fileContext },
    });

    const elapsed = prettyMs(Date.now() - start);

    divider();
    sectionHeader("💬  Answer", brand.success);
    console.log();

    if (result) {
      await typeWriter(cleanModelOutput(result));
    }

    console.log();
    showSummaryBox(
      "Ask Summary",
      [
        { label: "Time elapsed", value: elapsed },
        { label: "Model", value: model },
        file ? { label: "File", value: fileContext } : null,
      ].filter(Boolean),
      brand.success
    );

    if (interactive) {
      await askLoop(targetDir, fileContext);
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

async function askLoop(targetDir, currentFile) {
  while (true) {
    divider();
    const next = await p.text({
      message: brand.white("Ask another question (or leave blank to exit):"),
      placeholder: "e.g. What does the render function do?",
    });

    if (p.isCancel(next) || !next?.trim()) {
      p.outro(brand.success("  Done asking. ⚡  "));
      break;
    }

    const start = Date.now();
    try {
      const result = await runOrchestrator({
        mode: "ask",
        prompt: next,
        targetDir,
        options: { file: currentFile },
      });
      const elapsed = prettyMs(Date.now() - start);
      divider();
      if (result) await typeWriter(cleanModelOutput(result));
      console.log(`\n  ${brand.muted("Answered in " + elapsed)}`);
    } catch (err) {
      showError(err.message);
    }
  }
}
