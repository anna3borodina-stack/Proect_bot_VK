import nodemailer from "nodemailer";
import { env, isSmtpConfigured } from "../config/env";
import { logger } from "../utils/logger";
import { maskEmail } from "../utils/sanitize";

export type HandoffPayload = {
  name: string;
  email: string;
  comment?: string;
  channel: "vk" | "api";
  /** Не логировать открытым текстом — только маска */
  meta?: { peerId?: number; sessionId?: string };
};

export async function sendHandoffEmail(
  payload: HandoffPayload
): Promise<{ ok: boolean; detail?: string }> {
  const subject = `[NEWGOLD Bot] Передача менеджеру (${payload.channel})`;
  const body = [
    `Имя: ${payload.name}`,
    `Email: ${payload.email}`,
    payload.comment ? `Комментарий: ${payload.comment}` : "",
    env.MANAGER_TELEGRAM ? `Telegram магазина (справочно): ${env.MANAGER_TELEGRAM}` : "",
    payload.meta?.peerId != null ? `VK peer_id: ${payload.meta.peerId}` : "",
    payload.meta?.sessionId ? `Сессия API: ${payload.meta.sessionId}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  logger.info("handoff_request", {
    channel: payload.channel,
    emailMask: maskEmail(payload.email),
    peerId: payload.meta?.peerId,
    sessionId: payload.meta?.sessionId,
  });

  if (!isSmtpConfigured()) {
    logger.warn("handoff_email_skipped_no_smtp");
    return { ok: true, detail: "smtp_not_configured_logged" };
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: env.MANAGER_EMAIL,
    subject,
    text: body,
  });

  return { ok: true };
}
