// src/modes/plan.js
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

export async function planMode({ task, dir, review, vuln, file, interactive }) {
  const targetDir = resolve(dir || process.cwd());
  showModeBadge("plan");

  const cfg = buildOpenRouterClient();
  if (!cfg) {
    showApiKeyWarning();
    process.exit(1);
  }

  const { model } = getConfig();
  let fileContext = "";

  if (file) {
    const fullPath = resolve(targetDir, file);
    if (existsSync(fullPath)) {
      fileContext = relative(targetDir, fullPath);
      console.log(`  ${brand.muted("File:")} ${brand.accent(fileContext)}`);
    }
  }

  console.log(
    `  ${brand.muted("Model:")} ${brand.primary(model)}  ${brand.muted("│")}  ${brand.muted("Dir:")} ${brand.accent(targetDir)}\n`
  );

  // Determine sub-mode from flags
  let subMode = null;
  let userTask = task;

  if (!subMode && !userTask && interactive) {
    p.intro(brand.accent("  🗺️  Plan Mode  "));

    const choice = await p.select({
      message: brand.white("What do you want to do?"),
      options: [
        { value: "plan", label: "🗺  Plan a new feature", hint: "Get a detailed implementation plan" },
        { value: "review", label: "🔍  Review codebase", hint: "Full code quality review" },
        { value: "vuln", label: "🛡  Scan vulnerabilities", hint: "Security audit of your code" },
        { value: "file_review", label: "📄  Analyze a specific file" },
      ],
    });

    if (p.isCancel(choice)) {
      p.cancel(brand.muted("Cancelled."));
      process.exit(0);
    }

    subMode = choice;

    if (choice === "plan") {
      const input = await p.text({
        message: brand.white("Describe the feature to plan:"),
        placeholder: "e.g. Add real-time notifications using WebSockets",
        validate(v) { if (!v.trim()) return "Please describe the feature."; },
      });
      if (p.isCancel(input)) { p.cancel(); process.exit(0); }
      userTask = input;
    }

    if (choice === "file_review") {
      const fileInput = await p.text({
        message: brand.white("Enter the file path to analyze:"),
        placeholder: "e.g. src/auth/middleware.js",
        validate(v) { if (!v.trim()) return "Please enter a file path."; },
      });
      if (p.isCancel(fileInput)) { p.cancel(); process.exit(0); }
      fileContext = fileInput;
      subMode = "review";
    }
  } else {
    // From CLI flags
    if (vuln) subMode = "vuln";
    else if (review) subMode = "review";
    else subMode = "plan";
  }

  console.log();
  const modeLabels = {
    plan: `Planning feature: "${userTask}"`,
    review: fileContext ? `Reviewing file: ${fileContext}` : "Reviewing entire codebase",
    vuln: fileContext ? `Scanning file: ${fileContext}` : "Scanning entire codebase",
  };
  logAgentEvent("thinking", modeLabels[subMode] || userTask);
  divider();

  const start = Date.now();

  try {
    const result = await runOrchestrator({
      mode: "plan",
      prompt: userTask || "",
      targetDir,
      options: {
        file: fileContext,
        review: subMode === "review",
        vuln: subMode === "vuln",
      },
    });

    const elapsed = prettyMs(Date.now() - start);

    divider();

    const headers = {
      plan: "🗺️  Feature Plan",
      review: "🔍  Code Review",
      vuln: "🛡️  Security Report",
    };
    sectionHeader(headers[subMode] || "Plan", brand.accent);
    console.log();

    if (result) {
      await typeWriter(cleanModelOutput(result));
    }

    console.log();
    showSummaryBox(
      "Plan Summary",
      [
        { label: "Operation", value: headers[subMode] || "Plan" },
        { label: "Time elapsed", value: elapsed },
        { label: "Model", value: model },
        fileContext ? { label: "File", value: fileContext } : null,
      ].filter(Boolean),
      brand.accent
    );

    if (interactive) {
      await planLoop(targetDir);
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

async function planLoop(targetDir) {
  while (true) {
    divider();
    const action = await p.select({
      message: brand.white("What next?"),
      options: [
        { value: "plan", label: "🗺  Plan another feature" },
        { value: "review", label: "🔍  Review codebase" },
        { value: "vuln", label: "🛡  Security scan" },
        { value: "exit", label: "👋  Exit" },
      ],
    });

    if (p.isCancel(action) || action === "exit") {
      p.outro(brand.accent("  Planning complete. ⚡  "));
      break;
    }

    const start = Date.now();
    let prompt = "";

    if (action === "plan") {
      const t = await p.text({
        message: brand.white("Describe the feature:"),
        placeholder: "e.g. Add OAuth login with GitHub",
      });
      if (p.isCancel(t)) break;
      prompt = t;
    }

    try {
      const result = await runOrchestrator({
        mode: "plan",
        prompt,
        targetDir,
        options: { review: action === "review", vuln: action === "vuln" },
      });
      const elapsed = prettyMs(Date.now() - start);
      divider();
      if (result) await typeWriter(cleanModelOutput(result));
      console.log(`\n  ${brand.muted("Completed in " + elapsed)}`);
    } catch (err) {
      showError(err.message);
    }
  }
}
