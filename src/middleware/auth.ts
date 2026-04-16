import type { RequestHandler } from "express";
import { env } from "../config/env";

/** Защита HTTP API чата общим секретом (Bearer). */
export const requireBotSecret: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ")
    ? header.slice("Bearer ".length)
    : undefined;
  if (!token || token !== env.BOT_SECRET_KEY) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
};
