// src/tools/filesystem.js
import {
  mkdirSync,
  writeFileSync,
  readFileSync,
  existsSync,
  readdirSync,
  statSync,
  unlinkSync,
  renameSync,
} from "fs";
import { resolve, relative, dirname, join } from "path";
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

// ─── Directory Operations ─────────────────────────────────────────────────────

export function createDirectory(targetDir, name) {
  const full = resolve(targetDir, name);
  mkdirSync(full, { recursive: true });
  logAgentEvent("dir", `Created ${relative(process.cwd(), full)}`);
  return { success: true, path: full };
}

// ─── File CRUD ────────────────────────────────────────────────────────────────

export function createFile(targetDir, relativePath, content) {
  const full = resolve(targetDir, relativePath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, "utf-8");
  logAgentEvent("file", `Created  ${relative(process.cwd(), full)}`);
  return { success: true, path: full };
}

export function readFile(targetDir, relativePath) {
  const full = resolve(targetDir, relativePath);
  if (!existsSync(full)) return { success: false, error: "File not found" };
  const content = readFileSync(full, "utf-8");
  return { success: true, content, path: full };
}

export function updateFile(targetDir, relativePath, content) {
  const full = resolve(targetDir, relativePath);
  if (!existsSync(full)) {
    // create if missing
    mkdirSync(dirname(full), { recursive: true });
  }
  writeFileSync(full, content, "utf-8");
  logAgentEvent("file", `Updated  ${relative(process.cwd(), full)}`);
  return { success: true, path: full };
}

export function deleteFile(targetDir, relativePath) {
  const full = resolve(targetDir, relativePath);
  if (!existsSync(full)) return { success: false, error: "File not found" };
  unlinkSync(full);
  logAgentEvent("file", `Deleted  ${relative(process.cwd(), full)}`);
  return { success: true };
}

// ─── Directory reading ────────────────────────────────────────────────────────

export function listFiles(targetDir, maxDepth = 6) {
  const results = [];
  const base = resolve(targetDir);

  function walk(dir, depth) {
    if (depth > maxDepth) return;
    let entries;
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const entry of entries) {
      if (IGNORED_DIRS.has(entry) || entry.startsWith(".")) continue;
      const full = join(dir, entry);
      const rel = relative(base, full);
      let stat;
      try {
        stat = statSync(full);
      } catch {
        continue;
      }
      if (stat.isDirectory()) {
        walk(full, depth + 1);
      } else {
        results.push(rel);
      }
    }
  }

  walk(base, 0);
  return results;
}

export function readCodebase(targetDir, maxFiles = 60, maxFileSize = 50000) {
  const files = listFiles(targetDir);
  const codeExts = new Set([
    ".js", ".ts", ".jsx", ".tsx", ".py", ".go", ".rs", ".java",
    ".c", ".cpp", ".cs", ".rb", ".php", ".swift", ".kt", ".vue",
    ".svelte", ".html", ".css", ".scss", ".json", ".yaml", ".yml",
    ".toml", ".md", ".env.example", ".sh", ".sql",
  ]);

  const results = [];
  for (const f of files.slice(0, maxFiles)) {
    const ext = "." + f.split(".").pop();
    if (!codeExts.has(ext)) continue;
    try {
      const content = readFileSync(resolve(targetDir, f), "utf-8");
      if (content.length > maxFileSize) {
        results.push({ path: f, content: content.slice(0, maxFileSize) + "\n... [truncated]" });
      } else {
        results.push({ path: f, content });
      }
    } catch {}
  }
  return results;
}

// ─── Tool definitions for OpenAI Agents SDK ───────────────────────────────────

export function buildFileSystemTools(targetDir) {
  return [
    {
      name: "create_directory",
      description: "Create a new directory (and parents) in the target project",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative directory path to create" },
        },
        required: ["path"],
      },
      execute: async ({ path: p }) => {
        const res = createDirectory(targetDir, p);
        return JSON.stringify(res);
      },
    },
    {
      name: "create_file",
      description: "Create a new file with content at the given relative path",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file path" },
          content: { type: "string", description: "Full file content" },
        },
        required: ["path", "content"],
      },
      execute: async ({ path: p, content }) => {
        const res = createFile(targetDir, p, content);
        return JSON.stringify(res);
      },
    },
    {
      name: "read_file",
      description: "Read a file's content from the project",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file path" },
        },
        required: ["path"],
      },
      execute: async ({ path: p }) => {
        const res = readFile(targetDir, p);
        return JSON.stringify(res);
      },
    },
    {
      name: "update_file",
      description: "Update (overwrite) an existing file with new content",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file path" },
          content: { type: "string", description: "New full file content" },
        },
        required: ["path", "content"],
      },
      execute: async ({ path: p, content }) => {
        const res = updateFile(targetDir, p, content);
        return JSON.stringify(res);
      },
    },
    {
      name: "delete_file",
      description: "Delete a file from the project",
      parameters: {
        type: "object",
        properties: {
          path: { type: "string", description: "Relative file path to delete" },
        },
        required: ["path"],
      },
      execute: async ({ path: p }) => {
        const res = deleteFile(targetDir, p);
        return JSON.stringify(res);
      },
    },
    {
      name: "list_files",
      description: "List all files in the project directory",
      parameters: {
        type: "object",
        properties: {
          depth: { type: "number", description: "Max directory depth (default 6)" },
        },
        required: [],
      },
      execute: async ({ depth = 6 }) => {
        const files = listFiles(targetDir, depth);
        return JSON.stringify({ files, count: files.length });
      },
    },
    {
      name: "read_codebase",
      description: "Read all source files in the project for analysis/review",
      parameters: {
        type: "object",
        properties: {
          maxFiles: { type: "number", description: "Max files to read (default 60)" },
        },
        required: [],
      },
      execute: async ({ maxFiles = 60 }) => {
        const files = readCodebase(targetDir, maxFiles);
        return JSON.stringify({ files, count: files.length });
      },
    },
  ];
}