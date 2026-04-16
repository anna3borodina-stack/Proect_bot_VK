import { env } from "../config/env.js";

const levels = { debug: 10, info: 20, warn: 30, error: 40 };
const current = levels[env.LOG_LEVEL] ?? levels.info;

function log(level: keyof typeof levels, msg: string, meta?: Record<string, unknown>) {
  if (levels[level] < current) return;
  const line = meta
    ? `${new Date().toISOString()} [${level.toUpperCase()}] ${msg} ${JSON.stringify(meta)}`
    : `${new Date().toISOString()} [${level.toUpperCase()}] ${msg}`;
  console[level === "error" ? "error" : "log"](line);
}

export const logger = {
  debug: (msg: string, meta?: Record<string, unknown>) => log("debug", msg, meta),
  info: (msg: string, meta?: Record<string, unknown>) => log("info", msg, meta),
  warn: (msg: string, meta?: Record<string, unknown>) => log("warn", msg, meta),
  error: (msg: string, meta?: Record<string, unknown>) => log("error", msg, meta),
};
