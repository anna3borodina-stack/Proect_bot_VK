import { config } from "dotenv";
import { z } from "zod";

config();

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL: z.string().min(1).default("gpt-4o-mini"),
  ALLOWED_ORIGIN: z.string().min(1).default("http://localhost:3000"),
  MANAGER_EMAIL: z.string().email(),
  MANAGER_TELEGRAM: z.string().optional(),
  BOT_SECRET_KEY: z.string().min(16),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(30),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  VK_GROUP_ID: z.preprocess(
    (v) => (v === "" || v === undefined || v === null ? undefined : Number(v)),
    z.number().int().positive().optional()
  ),
  VK_API_TOKEN: z.string().optional(),
  VK_CONFIRMATION_CODE: z.string().optional(),
  VK_CALLBACK_SECRET: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().email().optional(),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);

export function isVkConfigured(): boolean {
  return Boolean(
    env.VK_GROUP_ID &&
      env.VK_API_TOKEN &&
      env.VK_CONFIRMATION_CODE &&
      env.VK_CONFIRMATION_CODE.length > 0
  );
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    env.SMTP_HOST &&
      env.SMTP_PORT &&
      env.SMTP_USER &&
      env.SMTP_PASS &&
      env.SMTP_FROM
  );
}
