// src/utils/config.js
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";
import OpenAI from "openai";
import dotenv from 'dotenv/config';

export function loadEnvSync() {
    const locations = [
        resolve(process.cwd(), ".env"),
        resolve(process.env.HOME || "", ".manishclaw", ".env"),
    ];
    for (const p of locations) {
        if (existsSync(p)) {
            try { parseEnv(readFileSync(p, "utf-8")); } catch {}
            break;
        }
    }
}

function parseEnv(raw) {
  for (const line of raw.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const key = t.slice(0, eq).trim();
    const val = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

export function getConfig() {
  const locations = [
    resolve(process.cwd(), ".env"),
    resolve(process.env.HOME || "", ".manishclaw", ".env"),
  ];
  for (const p of locations) {
    if (existsSync(p)) {
      try { parseEnv(readFileSync(p, "utf-8")); } catch {}
      break;
    }
  }
  return {
    apiKey: process.env.OPENROUTER_API_KEY || "",
    model: process.env.OPENROUTER_MODEL || "openai/gpt-oss-120b",
    appName: process.env.APP_NAME || "ManishClaw",
    appUrl: process.env.APP_URL || "https://github.com/manishclaw",
  };
}

export function buildOpenRouterClient() {
  const { apiKey, model, appName, appUrl } = getConfig();
  if (!apiKey || apiKey.includes("your-key") || apiKey.length < 10) return null;
  const client = new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": appUrl,
      "X-Title": appName,
    },
  });
  return { client, model };
}