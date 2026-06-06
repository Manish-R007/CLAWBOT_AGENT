#!/usr/bin/env node
// bin/manishclaw.js

import { readFileSync, existsSync } from "fs";
import { resolve } from "path";


function loadEnvSync() {
  const locations = [
    resolve(process.cwd(), ".env"),
    resolve(process.env.HOME || "", ".manishclaw", ".env"),
  ];
  for (const p of locations) {
    if (existsSync(p)) {
      try {
        const raw = readFileSync(p, "utf-8");
        for (const line of raw.split("\n")) {
          const t = line.trim();
          if (!t || t.startsWith("#")) continue;
          const eq = t.indexOf("=");
          if (eq === -1) continue;
          const key = t.slice(0, eq).trim();
          const val = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
          if (!process.env[key]) process.env[key] = val;
        }
      } catch {}
      break;
    }
  }
}
loadEnvSync();


import { program } from "commander";
import { wakeup } from "../src/commands/wakeup.js";
import { agentMode } from "../src/modes/agent.js";
import { askMode } from "../src/modes/ask.js";
import { planMode } from "../src/modes/plan.js";

// ── Program ───────────────────────────────────────────────────────────────────
program
  .name("manishclaw")
  .description(
    "⚡ ManishClaw — Agentic AI CLI with Agent · Ask · Plan modes\n" +
    "   Powered by OpenAI Agents SDK + OpenRouter (free tier)"
  )
  .version("1.0.0", "-v, --version", "Show ManishClaw version");

// ── wakeup ────────────────────────────────────────────────────────────────────
program
  .command("wakeup")
  .description("🌟 Wake up ManishClaw — enter the interactive launcher")
  .option("-m, --mode <mode>", "Jump directly to a mode: agent | ask | plan")
  .action((opts) => wakeup(opts));

// ── agent ─────────────────────────────────────────────────────────────────────
program
  .command("agent [prompt...]")
  .description("🤖 Agent mode — build projects, create files, code anything")
  .option("-d, --dir <directory>", "Target directory (default: current)", process.cwd())
  .action(async (promptParts, opts) => {
    const prompt = promptParts.join(" ").trim();
    await agentMode({ prompt, dir: opts.dir, interactive: !prompt });
  });

// ── ask ───────────────────────────────────────────────────────────────────────
program
  .command("ask [question...]")
  .description("💬 Ask mode — explain code, answer questions about your project")
  .option("-f, --file <file>", "Focus on a specific file")
  .option("-d, --dir <directory>", "Project directory (default: current)", process.cwd())
  .action(async (questionParts, opts) => {
    const question = questionParts.join(" ").trim();
    await askMode({ question, file: opts.file, dir: opts.dir, interactive: !question });
  });

// ── plan ──────────────────────────────────────────────────────────────────────
program
  .command("plan [task...]")
  .description("🗺️  Plan mode — feature planning, code review, vulnerability scan")
  .option("-d, --dir <directory>", "Project directory (default: current)", process.cwd())
  .option("--review", "Full codebase review")
  .option("--vuln", "Security vulnerability scan")
  .option("-f, --file <file>", "Focus on a specific file")
  .action(async (taskParts, opts) => {
    const task = taskParts.join(" ").trim();
    await planMode({
      task,
      dir: opts.dir,
      review: !!opts.review,
      vuln: !!opts.vuln,
      file: opts.file,
      interactive: !task && !opts.review && !opts.vuln,
    });
  });

// ── Default: no args → wakeup ─────────────────────────────────────────────────
if (process.argv.length <= 2) {
  wakeup({});
} else {
  program.parse(process.argv);
}