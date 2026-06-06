import chalk from "chalk";
import gradient from "gradient-string";
import boxen from "boxen";
import ora from "ora";
import wrapAnsi from "wrap-ansi";
import { spinners } from "./spinner.js";

export const brand = {
  primary: chalk.hex("#20C7D9"),
  secondary: chalk.hex("#E85D8F"),
  accent: chalk.hex("#F4B740"),
  muted: chalk.hex("#7B8794"),
  success: chalk.hex("#3DDC97"),
  warning: chalk.hex("#F2B84B"),
  error: chalk.hex("#FF5A5F"),
  dim: chalk.hex("#46515F"),
  white: chalk.hex("#EDF2F7"),
};

const titleGradient = gradient(["#20C7D9", "#E85D8F", "#F4B740"]);
const subtleGradient = gradient(["#7B8794", "#B7C0CC"]);

const LOGO = `
 __  __             _     _      ____ _
|  \\/  | __ _ _ __ (_)___| |__  / ___| | __ ___      __
| |\\/| |/ _\` | '_ \\| / __| '_ \\| |   | |/ _\` \\ \\ /\\ / /
| |  | | (_| | | | | \\__ \\ | | | |___| | (_| |\\ V  V /
|_|  |_|\\__,_|_| |_|_|___/_| |_|\\____|_|\\__,_| \\_/\\_/
`;

function termWidth(max = 92) {
  return Math.max(56, Math.min(process.stdout.columns || 80, max));
}

export function showBanner() {
  console.clear();
  console.log(titleGradient(LOGO));

  console.log(
    boxen(
      [
        brand.primary.bold("Agentic AI CLI"),
        subtleGradient("Agent mode | Ask mode | Plan mode"),
        brand.muted("Build, explain, plan, review, and scan codebases"),
      ].join("\n"),
      {
        padding: { top: 1, bottom: 1, left: 3, right: 3 },
        margin: { left: 2, bottom: 1 },
        borderStyle: "single",
        borderColor: "#20C7D9",
      }
    )
  );
}

export function showModeBadge(mode) {
  const badges = {
    agent: {
      label: "AGENT MODE",
      color: brand.primary,
      border: "#20C7D9",
    },
    ask: {
      label: "ASK MODE",
      color: brand.success,
      border: "#3DDC97",
    },
    plan: {
      label: "PLAN MODE",
      color: brand.accent,
      border: "#F4B740",
    },
  };

  const badge = badges[mode] || badges.agent;
  console.log(
    boxen(`${badge.color.bold(badge.label)}\n${brand.muted(getModeDesc(mode))}`, {
      padding: { top: 0, bottom: 0, left: 2, right: 2 },
      margin: { left: 2, top: 1, bottom: 1 },
      borderStyle: "single",
      borderColor: badge.border,
    })
  );
}

function getModeDesc(mode) {
  return {
    agent: "Create files, modify code, and complete implementation tasks",
    ask: "Explain code and answer questions about the project",
    plan: "Plan features, review quality, and scan security risks",
  }[mode] || "";
}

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

export function logAgentEvent(type, message) {
  const labels = {
    handoff: [brand.accent("HANDOFF"), "=>"],
    tool: [brand.primary("TOOL"), "=>"],
    thinking: [brand.secondary("THINK"), "=>"],
    done: [brand.success("DONE"), "=>"],
    error: [brand.error("ERROR"), "=>"],
    warning: [brand.warning("WARN"), "=>"],
    mail: [brand.success("MAIL"), "=>"],
    file: [brand.accent("FILE"), "=>"],
    dir: [brand.primary("DIR"), "=>"],
    agent: [brand.secondary("AGENT"), "=>"],
    plan: [brand.accent("PLAN"), "=>"],
    vuln: [brand.error("VULN"), "=>"],
  };

  const [label, arrow] = labels[type] || [brand.muted("INFO"), "=>"];
  const prefix = `  ${label.padEnd(14)} ${brand.muted(arrow)} `;
  const width = Math.max(40, (process.stdout.columns || 80) - 20);
  const wrapped = wrapAnsi(String(message || ""), width, { hard: true })
    .split("\n")
    .map((line, index) => index === 0 ? line : `${" ".repeat(18)}${line}`)
    .join("\n");

  console.log(`${prefix}${brand.white(wrapped)}`);
}

export function sectionHeader(title, color = brand.primary) {
  const width = termWidth();
  console.log();
  console.log(`  ${color.bold(title)}`);
  console.log(`  ${brand.dim("-".repeat(width - 4))}`);
}

export function showFileTree(files) {
  sectionHeader("Generated Project Structure");
  const tree = buildTree(files);
  printTree(tree, "", true);
  console.log();
}

function buildTree(files) {
  const root = {};
  for (const file of files) {
    const parts = file.replace(/^\.\//, "").replace(/\\/g, "/").split("/");
    let node = root;
    for (let index = 0; index < parts.length; index++) {
      const part = parts[index];
      if (index === parts.length - 1) {
        node[part] = null;
      } else {
        node[part] = node[part] || {};
        node = node[part];
      }
    }
  }
  return root;
}

function printTree(node, prefix, isRoot) {
  if (isRoot) console.log(`  ${brand.accent.bold("./")}`);

  const entries = Object.entries(node).sort(([a], [b]) => a.localeCompare(b));
  entries.forEach(([key, value], index) => {
    const isLast = index === entries.length - 1;
    const connector = isLast ? "`-- " : "|-- ";
    const childPrefix = prefix + (isLast ? "    " : "|   ");

    if (value === null) {
      console.log(`  ${brand.dim(prefix + connector)}${brand.white(key)}`);
    } else {
      console.log(`  ${brand.dim(prefix + connector)}${brand.primary.bold(key + "/")}`);
      printTree(value, childPrefix, false);
    }
  });
}

export function showCodeBlock(filename, code, language = "") {
  const width = termWidth();
  const label = language ? `${filename} (${language})` : filename;

  console.log(brand.dim(`  +-- ${label} ${"-".repeat(Math.max(0, width - label.length - 8))}`));
  String(code || "").split("\n").forEach((line, index) => {
    const lineNum = brand.dim(String(index + 1).padStart(3, " ") + " | ");
    const wrapped = wrapAnsi(line, width - 10, { hard: true });
    console.log(`  ${lineNum}${brand.white(wrapped)}`);
  });
  console.log(brand.dim(`  +${"-".repeat(width - 3)}`));
  console.log();
}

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
  const valueWidth = Math.max(32, termWidth() - labelWidth - 18);
  const lines = normalized.map((item) => {
    const label = String(item.label || "");
    const value = String(item.value ?? "");
    const wrapped = wrapAnsi(value, valueWidth, { hard: true }).split("\n");

    if (!label) return wrapped.map((line) => brand.white(line)).join("\n");

    const head = `${color(label.padEnd(labelWidth))}  ${brand.white(wrapped[0] || "")}`;
    const tail = wrapped
      .slice(1)
      .map((line) => `${" ".repeat(labelWidth)}  ${brand.white(line)}`);

    return [head, ...tail].join("\n");
  });

  console.log(
    boxen(`${color.bold(title)}\n\n${lines.join("\n")}`, {
      padding: { top: 1, bottom: 1, left: 2, right: 2 },
      margin: { left: 2, top: 1, bottom: 1 },
      borderStyle: "single",
      borderColor: "#46515F",
    })
  );
}

export async function shrinkLoader(text, durationMs = 900) {
  const frames = [
    "[----------]",
    "[##--------]",
    "[####------]",
    "[######----]",
    "[########--]",
    "[##########]",
  ];
  const interval = Math.max(80, Math.floor(durationMs / frames.length));

  for (const frame of frames) {
    process.stdout.write("\x1b[2J\x1b[0f");
    console.log(`\n  ${brand.primary.bold("ManishClaw")} ${brand.muted(frame)}`);
    console.log(`  ${brand.muted(text)}`);
    await sleep(interval);
  }
}

export async function typeWriter(text, delay = 3) {
  for (const line of String(text || "").split("\n")) {
    process.stdout.write(`${brand.white(line)}\n`);
    if (delay > 0) await sleep(delay);
  }
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function divider() {
  const width = termWidth();
  console.log(`  ${brand.dim("-".repeat(width - 4))}`);
}

export function showError(msg) {
  console.log(
    boxen(`${brand.error.bold("ERROR")}\n\n${brand.white(String(msg || "Unknown error"))}`, {
      padding: { top: 1, bottom: 1, left: 2, right: 2 },
      margin: { left: 2, top: 1, bottom: 1 },
      borderStyle: "single",
      borderColor: "#FF5A5F",
    })
  );
}

export function showApiKeyWarning() {
  console.log(
    boxen(
      [
        brand.warning.bold("OpenRouter API key required"),
        "",
        brand.white("Create a .env file in the project root:"),
        "",
        brand.dim("OPENROUTER_API_KEY=sk-or-v1-your-key"),
        brand.dim("OPENROUTER_MODEL=openai/gpt-oss-120b"),
        "",
        brand.muted("Get a key at ") + brand.primary("https://openrouter.ai"),
      ].join("\n"),
      {
        padding: { top: 1, bottom: 1, left: 3, right: 3 },
        margin: { left: 2, top: 1, bottom: 1 },
        borderStyle: "single",
        borderColor: "#F2B84B",
      }
    )
  );
}
