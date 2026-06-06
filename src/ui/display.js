// src/ui/display.js
import chalk from "chalk";
import gradient from "gradient-string";
import boxen from "boxen";
import ora from "ora";
import wrapAnsi from "wrap-ansi";
import { spinners } from "./spinner.js";

// ─── Brand colors ────────────────────────────────────────────────────────────
export const brand = {
  primary: chalk.hex("#00F5FF"),       // cyan electric
  secondary: chalk.hex("#FF2D78"),     // hot magenta
  accent: chalk.hex("#FFD700"),        // gold
  muted: chalk.hex("#636E7B"),
  success: chalk.hex("#00FF94"),
  warning: chalk.hex("#FFB800"),
  error: chalk.hex("#FF4444"),
  dim: chalk.hex("#3D4B5C"),
  white: chalk.hex("#E8EDF2"),
};

const claw = gradient(["#00F5FF", "#FF2D78", "#FFD700"]);
const subtleGrad = gradient(["#636E7B", "#9BA8B5"]);

// ─── ASCII art logo ───────────────────────────────────────────────────────────
const LOGO = `
 ███╗   ███╗ █████╗ ███╗   ██╗██╗███████╗██╗  ██╗ ██████╗██╗      █████╗ ██╗    ██╗
 ████╗ ████║██╔══██╗████╗  ██║██║██╔════╝██║  ██║██╔════╝██║     ██╔══██╗██║    ██║
 ██╔████╔██║███████║██╔██╗ ██║██║███████╗███████║██║     ██║     ███████║██║ █╗ ██║
 ██║╚██╔╝██║██╔══██║██║╚██╗██║██║╚════██║██╔══██║██║     ██║     ██╔══██║██║███╗██║
 ██║ ╚═╝ ██║██║  ██║██║ ╚████║██║███████║██║  ██║╚██████╗███████╗██║  ██║╚███╔███╔╝
 ╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝╚══════╝╚═╝  ╚═╝ ╚═════╝╚══════╝╚═╝  ╚═╝ ╚══╝╚══╝ 
`;

const MINI_CLAW = `
  ╔╦╗╔═╗╔╗╔╦╔═╗╦ ╦╔═╗╦  ╔═╗╦ ╦
  ║║║╠═╣║║║║╚═╗╠═╣║  ║  ╠═╣║║║
  ╩ ╩╩ ╩╝╚╝╩╚═╝╩ ╩╚═╝╩═╝╩ ╩╚╩╝
`;

// ─── Banner ───────────────────────────────────────────────────────────────────
export function showBanner() {
  console.clear();
  console.log(claw(LOGO));

  const tagline = boxen(
    [
      brand.primary("  ⚡ Agentic AI CLI  ") +
        brand.muted("│") +
        brand.secondary("  Multi-Agent System  ") +
        brand.muted("│") +
        brand.accent("  OpenRouter Free Tier  "),
      "",
      subtleGrad(
        "  Agent Mode · Ask Mode · Plan Mode  ─  build · explain · plan · review  "
      ),
    ].join("\n"),
    {
      padding: { top: 0, bottom: 0, left: 2, right: 2 },
      margin: { left: 2 },
      borderStyle: "double",
      borderColor: "#00F5FF",
      backgroundColor: "#0A0E14",
    }
  );
  console.log(tagline);
  console.log();
}

// ─── Mode badge ───────────────────────────────────────────────────────────────
export function showModeBadge(mode) {
  const badges = {
    agent: {
      icon: "🤖",
      label: "AGENT MODE",
      color: brand.primary,
      bg: "#001A1F",
      border: "#00F5FF",
    },
    ask: {
      icon: "💬",
      label: "ASK MODE",
      color: brand.success,
      bg: "#001A10",
      border: "#00FF94",
    },
    plan: {
      icon: "🗺️",
      label: "PLAN MODE",
      color: brand.accent,
      bg: "#1A1500",
      border: "#FFD700",
    },
  };
  const b = badges[mode] || badges.agent;
  const badge = boxen(
    `${b.icon}  ${b.color.bold(b.label)}\n${brand.muted(getModeDesc(mode))}`,
    {
      padding: { top: 0, bottom: 0, left: 2, right: 2 },
      margin: { left: 2, top: 1, bottom: 1 },
      borderStyle: "round",
      borderColor: b.border,
    }
  );
  console.log(badge);
}

function getModeDesc(mode) {
  return {
    agent: "Build projects, create files, run full-stack tasks autonomously",
    ask: "Explain code, answer questions, explore your codebase",
    plan: "Plan features, review code, find vulnerabilities",
  }[mode] || "";
}

// ─── Spinner factory ──────────────────────────────────────────────────────────
export function createSpinner(text, type = "default") {
  const spinnerMap = {
    default: { interval: 80, frames: spinners.claw },
    think: { interval: 100, frames: spinners.think },
    build: { interval: 80, frames: spinners.build },
    scan: { interval: 80, frames: spinners.scan },
  };

  return ora({
    text: brand.muted(text),
    spinner: spinnerMap[type] || spinnerMap.default,
    color: "cyan",
    prefixText: "  ",
  });
}

// ─── Agent activity log ───────────────────────────────────────────────────────
export function logAgentEvent(type, message) {
  const icons = {
    handoff: brand.accent("  ⇄ HANDOFF  ") + brand.muted("→"),
    tool: brand.primary("  ⚙ TOOL     ") + brand.muted("→"),
    thinking: brand.secondary("  ◈ THINKING ") + brand.muted("→"),
    done: brand.success("  ✔ DONE     ") + brand.muted("→"),
    error: brand.error("  ✖ ERROR    ") + brand.muted("→"),
    file: brand.accent("  📄 FILE    ") + brand.muted("→"),
    dir: brand.primary("  📁 DIR     ") + brand.muted("→"),
    agent: brand.secondary("  🤖 AGENT   ") + brand.muted("→"),
    plan: brand.accent("  🗺  PLAN    ") + brand.muted("→"),
    vuln: brand.error("  🔍 VULN    ") + brand.muted("→"),
  };
  const icon = icons[type] || brand.muted("  ·          →");
  const wrapped = wrapAnsi(message, process.stdout.columns - 20 || 80, {
    hard: true,
  });
  console.log(`${icon} ${brand.white(wrapped)}`);
}

// ─── Section headers ──────────────────────────────────────────────────────────
export function sectionHeader(title, color = brand.primary) {
  const width = Math.min(process.stdout.columns || 80, 90);
  const line = "─".repeat(width - 4);
  console.log();
  console.log(`  ${color.bold(title)}`);
  console.log(`  ${brand.dim(line)}`);
}

// ─── File tree display ────────────────────────────────────────────────────────
export function showFileTree(files) {
  sectionHeader("📦 Generated Project Structure");
  const tree = buildTree(files);
  printTree(tree, "", true);
  console.log();
}

function buildTree(files) {
  const root = {};
  for (const f of files) {
    const parts = f.replace(/^\.\//, "").split("/");
    let node = root;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i === parts.length - 1) {
        node[part] = null; // leaf = file
      } else {
        node[part] = node[part] || {};
        node = node[part];
      }
    }
  }
  return root;
}

function printTree(node, prefix, isRoot) {
  if (isRoot) {
    console.log(`  ${brand.accent.bold("./")}`);
  }
  const entries = Object.entries(node);
  entries.forEach(([key, val], idx) => {
    const isLast = idx === entries.length - 1;
    const connector = isLast ? "└── " : "├── ";
    const childPrefix = prefix + (isLast ? "    " : "│   ");
    if (val === null) {
      // file
      console.log(
        `  ${brand.dim(prefix + connector)}${brand.white(key)}`
      );
    } else {
      // directory
      console.log(
        `  ${brand.dim(prefix + connector)}${brand.primary.bold(key + "/")}`
      );
      printTree(val, childPrefix, false);
    }
  });
}

// ─── Code block display ───────────────────────────────────────────────────────
export function showCodeBlock(filename, code, language = "") {
  const width = Math.min(process.stdout.columns || 80, 90);
  const header = `  ┌─ ${brand.accent(filename)} ${"─".repeat(Math.max(0, width - filename.length - 8))}`;
  const footer = `  └${"─".repeat(width - 3)}`;

  console.log(brand.dim(header));
  const lines = code.split("\n");
  lines.forEach((line, i) => {
    const lineNum = brand.dim(String(i + 1).padStart(3, " ") + " │ ");
    const wrapped = wrapAnsi(line, width - 8, { hard: true });
    console.log(`  ${lineNum}${brand.white(wrapped)}`);
  });
  console.log(brand.dim(footer));
  console.log();
}

// ─── Result summary box ───────────────────────────────────────────────────────
export function showSummaryBox(title, items, color = brand.primary) {
  const normalized = items.map((item) =>
    typeof item === "string"
      ? { label: "", value: item }
      : { label: item.label, value: item.value }
  );

  const labelWidth = Math.min(
    22,
    Math.max(10, ...normalized.map((item) => String(item.label || "").length))
  );
  const valueWidth = 58;
  const gap = "  ";
  const cleanContent = normalized
    .map((item) => {
      const label = String(item.label || "");
      const value = String(item.value ?? "");
      const wrapped = wrapAnsi(value, valueWidth, { hard: true }).split("\n");

      if (!label) {
        return wrapped.map((line) => `  ${brand.white(line)}`).join("\n");
      }

      const first = `${color(label.padEnd(labelWidth))}${gap}${brand.white(wrapped[0] || "")}`;
      const rest = wrapped
        .slice(1)
        .map((line) => `${" ".repeat(labelWidth)}${gap}${brand.white(line)}`);

      return [`  ${first}`, ...rest.map((line) => `  ${line}`)].join("\n");
    })
    .join("\n");

  console.log(
    boxen(`${color.bold(title)}\n\n${cleanContent}`, {
      padding: { top: 1, bottom: 1, left: 2, right: 2 },
      margin: { left: 2, top: 1, bottom: 1 },
      borderStyle: "single",
      borderColor: "#636E7B",
    })
  );
  return;

  const content = items
    .map((item) =>
      typeof item === "string"
        ? `  ${brand.muted("•")} ${brand.white(item)}`
        : `  ${brand.muted("•")} ${color(item.label + ":")} ${brand.white(item.value)}`
    )
    .join("\n");

  const box = boxen(`${color.bold(title)}\n\n${content}`, {
    padding: { top: 0, bottom: 0, left: 2, right: 2 },
    margin: { left: 2, top: 1, bottom: 1 },
    borderStyle: "round",
    borderColor: "#636E7B",
  });
  console.log(box);
}

// ─── Shrinking loader (ASCII "image shrink" effect) ───────────────────────────
export async function shrinkLoader(text, durationMs = 2000) {
  const frames = [
    `
  ╔══════════════════════════════════════╗
  ║  🤖  ManishClaw is thinking hard...  ║
  ║  ████████████████████████  100%      ║
  ╚══════════════════════════════════════╝`,
    `
   ╔════════════════════════════════╗
   ║  🤖  Processing your task...  ║
   ║  ████████████████░░░░  75%    ║
   ╚════════════════════════════════╝`,
    `
    ╔══════════════════════════╗
    ║  🤖  Working on it...   ║
    ║  ████████████░░░░  60%  ║
    ╚══════════════════════════╝`,
    `
     ╔════════════════════╗
     ║  🤖  Almost...    ║
     ║  ████████░░  40%  ║
     ╚════════════════════╝`,
    `
      ╔══════════════╗
      ║  🤖  ...     ║
      ║  ████  20%   ║
      ╚══════════════╝`,
    `
       ╔════════╗
       ║  🤖   ║
       ╚════════╝`,
    `
        ╔════╗
        ║ ⚡ ║
        ╚════╝`,
  ];

  let i = 0;
  const interval = Math.floor(durationMs / frames.length);

  return new Promise((resolve) => {
    const id = setInterval(() => {
      process.stdout.write("\x1b[2J\x1b[0f"); // clear screen
      console.log(brand.primary(frames[i % frames.length]));
      console.log(`\n  ${brand.muted(text)}`);
      i++;
      if (i >= frames.length) {
        clearInterval(id);
        resolve();
      }
    }, interval);
  });
}

// ─── Typing effect for AI response ───────────────────────────────────────────
export async function typeWriter(text, delay = 8) {
  const lines = text.split("\n");
  for (const line of lines) {
    for (const char of line) {
      process.stdout.write(brand.white(char));
      await sleep(delay);
    }
    process.stdout.write("\n");
  }
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ─── Divider ──────────────────────────────────────────────────────────────────
export function divider() {
  const w = Math.min(process.stdout.columns || 80, 90);
  console.log(`  ${brand.dim("─".repeat(w - 4))}`);
}

// ─── Error display ────────────────────────────────────────────────────────────
export function showError(msg) {
  console.log(
    boxen(`${brand.error.bold("✖ ERROR")}\n\n  ${brand.white(msg)}`, {
      padding: 1,
      margin: { left: 2, top: 1, bottom: 1 },
      borderStyle: "round",
      borderColor: "red",
    })
  );
}

export function showApiKeyWarning() {
  console.log(
    boxen(
      [
        brand.warning.bold("⚠  API Key Required"),
        "",
        brand.white("ManishClaw needs an OpenRouter API key to work."),
        "",
        brand.muted("1. Get a FREE key at: ") + brand.primary("https://openrouter.ai"),
        brand.muted("2. Create a ") + brand.accent(".env") + brand.muted(" file:"),
        "",
        brand.dim("   OPENROUTER_API_KEY=sk-or-v1-your-key"),
        brand.dim("   OPENROUTER_MODEL=google/gemini-2.0-flash-exp:free"),
        "",
        brand.muted("Free tier models available:"),
        brand.success("   • google/gemini-2.0-flash-exp:free  ") + brand.muted("(recommended)"),
        brand.success("   • deepseek/deepseek-r1:free          ") + brand.muted("(best reasoning)"),
        brand.success("   • deepseek/deepseek-chat-v3-0324:free") + brand.muted("(best coding)"),
        brand.success("   • meta-llama/llama-3.3-70b-instruct:free"),
      ].join("\n"),
      {
        padding: { top: 1, bottom: 1, left: 3, right: 3 },
        margin: { left: 2, top: 1, bottom: 1 },
        borderStyle: "double",
        borderColor: "yellow",
      }
    )
  );
}
