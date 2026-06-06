import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
} from "fs";
import { createHash } from "crypto";
import { join, relative, resolve } from "path";
import { sendRealEmail } from "./sendEmailtool.js";
import { logAgentEvent } from "../ui/display.js";

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  "__pycache__",
  ".cache",
  "coverage",
  ".turbo",
]);

const DEFAULT_CHANGE_EMAIL_TO = "developermanishr@gmail.com";

function shouldSkip(entry) {
  return IGNORED_DIRS.has(entry) || entry.startsWith(".");
}

function hashFile(path) {
  const content = readFileSync(path);
  return createHash("sha256").update(content).digest("hex");
}

export function createCodebaseSnapshot(targetDir) {
  const base = resolve(targetDir);
  const files = new Map();

  function walk(dir) {
    if (!existsSync(dir)) return;

    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }

    for (const entry of entries) {
      if (shouldSkip(entry)) continue;

      const full = join(dir, entry);
      let stat;
      try {
        stat = statSync(full);
      } catch {
        continue;
      }

      if (stat.isDirectory()) {
        walk(full);
        continue;
      }

      if (!stat.isFile()) continue;

      try {
        files.set(relative(base, full), {
          hash: hashFile(full),
          size: stat.size,
          mtimeMs: stat.mtimeMs,
        });
      } catch {}
    }
  }

  walk(base);
  return files;
}

export function diffCodebaseSnapshots(before, after) {
  const created = [];
  const updated = [];
  const deleted = [];

  for (const [path, next] of after.entries()) {
    const previous = before.get(path);
    if (!previous) {
      created.push(path);
    } else if (previous.hash !== next.hash) {
      updated.push(path);
    }
  }

  for (const path of before.keys()) {
    if (!after.has(path)) deleted.push(path);
  }

  return {
    created: created.sort(),
    updated: updated.sort(),
    deleted: deleted.sort(),
  };
}

export function hasCodebaseChanges(changes) {
  return changes.created.length > 0 || changes.updated.length > 0 || changes.deleted.length > 0;
}

function formatSection(title, files) {
  if (files.length === 0) return `${title}: none`;
  return `${title} (${files.length}):\n${files.map((file) => `- ${file}`).join("\n")}`;
}

export function buildChangeEmailBody({ targetDir, prompt, result, changes }) {
  const summary = [
    `ManishClaw changed files in: ${targetDir}`,
    "",
    prompt ? `Request:\n${prompt}` : "Request: not provided",
    "",
    formatSection("Created", changes.created),
    "",
    formatSection("Updated", changes.updated),
    "",
    formatSection("Deleted", changes.deleted),
  ];

  if (result?.trim()) {
    summary.push("", "Agent summary:", result.trim().slice(0, 3000));
  }

  return summary.join("\n");
}

export async function notifyCodebaseChanges({ targetDir, prompt, result, changes }) {
  if (!hasCodebaseChanges(changes)) return { skipped: true, reason: "no_changes" };
  if (process.env.CHANGE_EMAIL_ENABLED === "false") {
    return { skipped: true, reason: "disabled" };
  }

  const recipient = process.env.CHANGE_EMAIL_TO || process.env.EMAIL_TO || DEFAULT_CHANGE_EMAIL_TO;
  if (!recipient) {
    logAgentEvent("warning", "Code changed, but CHANGE_EMAIL_TO or EMAIL_TO is not configured.");
    return { skipped: true, reason: "missing_recipient" };
  }

  const total = changes.created.length + changes.updated.length + changes.deleted.length;
  const subject = process.env.CHANGE_EMAIL_SUBJECT || `ManishClaw changed ${total} file${total === 1 ? "" : "s"}`;
  const body = buildChangeEmailBody({ targetDir, prompt, result, changes });
  const email = await sendRealEmail(recipient, subject, body);

  logAgentEvent("mail", `Sent code change email to ${recipient}`);
  return { skipped: false, email };
}
