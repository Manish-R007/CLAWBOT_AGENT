// src/commands/wakeup.js
import * as p from "@clack/prompts";
import chalk from "chalk";
import gradient from "gradient-string";
import {
  showBanner,
  brand,
  divider,
  showApiKeyWarning,
  showSummaryBox,
  shrinkLoader,
  sleep,
} from "../ui/display.js";
import { agentMode } from "../modes/agent.js";
import { askMode } from "../modes/ask.js";
import { planMode } from "../modes/plan.js";
import { buildOpenRouterClient, getConfig } from "../utils/config.js";
import { resolve } from "path";

export async function wakeup(opts) {
  // ── Boot sequence ─────────────────────────────────────────────────────────
  showBanner();

  // Shrinking boot animation
  await bootSequence();

  // API key check
  const cfg = buildOpenRouterClient();
  const { model } = getConfig();

  if (!cfg) {
    showApiKeyWarning();
    process.exit(1);
  }

  // ── Status panel ──────────────────────────────────────────────────────────
  showSummaryBox(
    "⚡  ManishClaw is awake",
    [
      { label: "Status", value: brand.success("● ONLINE") },
      { label: "Model", value: model },
      { label: "Directory", value: resolve(process.cwd()) },
      { label: "Agents", value: "Orchestrator · Architect · Coder · Explainer · Planner · Reviewer · VulnScanner" },
    ],
    brand.primary
  );

  console.log();

  // ── Direct mode from flag ─────────────────────────────────────────────────
  if (opts?.mode) {
    return launchMode(opts.mode, {});
  }

  // ── Interactive mode selector ─────────────────────────────────────────────
  p.intro(brand.primary("  Select a mode to begin  "));

  const mode = await p.select({
    message: brand.white("Choose your mode:"),
    options: [
      {
        value: "agent",
        label: `${brand.primary("🤖  Agent Mode")}`,
        hint: "Build projects, create files, code anything",
      },
      {
        value: "ask",
        label: `${brand.success("💬  Ask Mode")}`,
        hint: "Explain code, answer questions",
      },
      {
        value: "plan",
        label: `${brand.accent("🗺️  Plan Mode")}`,
        hint: "Plan features, review code, scan vulnerabilities",
      },
    ],
  });

  if (p.isCancel(mode)) {
    p.cancel(brand.muted("Shutting down ManishClaw."));
    process.exit(0);
  }

  divider();
  await launchMode(mode, { interactive: true });
}

async function launchMode(mode, options) {
  const dir = process.cwd();

  switch (mode) {
    case "agent":
      return agentMode({ dir, interactive: true, ...options });
    case "ask":
      return askMode({ dir, interactive: true, ...options });
    case "plan":
      return planMode({ dir, interactive: true, ...options });
    default:
      return agentMode({ dir, interactive: true, ...options });
  }
}

// ── Boot animation ─────────────────────────────────────────────────────────
async function bootSequence() {
  const frames = [
    {
      art: `
  ╔═══════════════════════════════════════════════════╗
  ║                                                   ║
  ║   ██████████████████████████████████████████████  ║
  ║   █                                            █  ║
  ║   █    ⚡  MANISHCLAW v1.0.0                   █  ║
  ║   █    🤖  Multi-Agent AI System               █  ║
  ║   █    ⚙   Initializing systems...            █  ║
  ║   █                                            █  ║
  ║   ██████████████████████████████████████████████  ║
  ║                                                   ║
  ╚═══════════════════════════════════════════════════╝`,
      color: brand.primary,
      delay: 300,
    },
    {
      art: `
   ╔═════════════════════════════════════════════╗
   ║                                             ║
   ║  ████████████████████████████████████████  ║
   ║  █                                       █  ║
   ║  █  ⚡ MANISHCLAW  ·  Loading agents...  █  ║
   ║  █  ████████████████████░░░░░░░  75%     █  ║
   ║  █                                       █  ║
   ║  ████████████████████████████████████████  ║
   ║                                             ║
   ╚═════════════════════════════════════════════╝`,
      color: brand.secondary,
      delay: 280,
    },
    {
      art: `
    ╔═══════════════════════════════════════╗
    ║                                       ║
    ║  ██████████████████████████████████  ║
    ║  █                                 █  ║
    ║  █  ⚡  Connecting to OpenRouter   █  ║
    ║  █  ████████████████████░░  80%    █  ║
    ║  █                                 █  ║
    ║  ██████████████████████████████████  ║
    ║                                       ║
    ╚═══════════════════════════════════════╝`,
      color: brand.accent,
      delay: 250,
    },
    {
      art: `
     ╔═══════════════════════════════╗
     ║                               ║
     ║  ████████████████████████████ ║
     ║  █                          █ ║
     ║  █  ⚡  Agents ready...     █ ║
     ║  █  ████████████████  95%   █ ║
     ║  █                          █ ║
     ║  ████████████████████████████ ║
     ║                               ║
     ╚═══════════════════════════════╝`,
      color: brand.success,
      delay: 220,
    },
    {
      art: `
      ╔═══════════════════════════╗
      ║                           ║
      ║  ██████████████████████  ║
      ║  █                     █ ║
      ║  █  ✔  ONLINE  100%    █ ║
      ║  █  ████████████████   █ ║
      ║  █                     █ ║
      ║  ██████████████████████  ║
      ║                           ║
      ╚═══════════════════════════╝`,
      color: brand.success,
      delay: 200,
    },
    {
      art: `
       ╔═══════════════════════╗
       ║                       ║
       ║  ████████████████████ ║
       ║  █                  █ ║
       ║  █   ✔  READY  ⚡   █ ║
       ║  ████████████████████ ║
       ║                       ║
       ╚═══════════════════════╝`,
      color: brand.primary,
      delay: 180,
    },
    {
      art: `
        ╔═══════════════════╗
        ║                   ║
        ║  ████████████████ ║
        ║  █   ⚡  M·C    █ ║
        ║  ████████████████ ║
        ║                   ║
        ╚═══════════════════╝`,
      color: brand.primary,
      delay: 150,
    },
  ];

  for (const frame of frames) {
    process.stdout.write("\x1b[2J\x1b[0f"); // clear
    // Re-draw mini banner
    const g = gradient(["#00F5FF", "#FF2D78", "#FFD700"]);
    console.log(g("\n  ╔╦╗╔═╗╔╗╔╦╔═╗╦ ╦╔═╗╦  ╔═╗╦ ╦\n  ║║║╠═╣║║║║╚═╗╠═╣║  ║  ╠═╣║║║\n  ╩ ╩╩ ╩╝╚╝╩╚═╝╩ ╩╚═╝╩═╝╩ ╩╚╩╝"));
    console.log(frame.color(frame.art));
    await sleep(frame.delay);
  }

  process.stdout.write("\x1b[2J\x1b[0f");
  showBanner();
  await sleep(200);
}