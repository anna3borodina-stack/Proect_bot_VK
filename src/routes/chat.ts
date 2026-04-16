import { Router } from "express";
import { z } from "zod";
import { sendHandoffEmail } from "../services/handoff";
import { qualifyLead } from "../services/lead-qualifier";
import {
  appendMessage,
  getHistory,
} from "../services/conversation";
import { replyAsNewgold } from "../services/openai";
import { validateBody } from "../middleware/validate";
import { sanitizeUserText, looksLikePromptInjection } from "../utils/sanitize";
import { logger } from "../utils/logger";
import { safeClientMessage, AppError } from "../utils/errors";

export const chatRouter = Router();

const chatBodySchema = z
  .object({
    message: z.string().min(1).max(4000).optional(),
    sessionId: z.string().max(128).optional(),
    userName: z.string().max(80).optional(),
    handoff: z
      .object({
        name: z.string().min(1).max(80),
        email: z.string().email(),
        comment: z.string().max(2000).optional(),
      })
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.handoff && (!data.message || !data.message.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Укажите поле message или handoff.",
      });
    }
  });

chatRouter.post(
  "/",
  validateBody(chatBodySchema),
  async (req, res) => {
    const body = req.body as z.infer<typeof chatBodySchema>;
    const sessionKey = `api:${body.sessionId ?? "anonymous"}`;

    try {
      if (body.handoff) {
        await sendHandoffEmail({
          name: body.handoff.name,
          email: body.handoff.email,
          comment: body.handoff.comment,
          channel: "api",
          meta: { sessionId: body.sessionId },
        });
        res.json({
          ok: true,
          message:
            "Спасибо! Передали ваши контакты менеджеру NEWGOLD — свяжутся по email.",
        });
        return;
      }

      if (!body.message?.trim()) {
        throw new AppError("message_required", 400, "Укажите текст сообщения.");
      }

      const raw = body.message;
      const text = sanitizeUserText(raw);
      const injection = looksLikePromptInjection(raw);
      if (injection) {
        logger.warn("possible_prompt_injection", { sessionKey });
      }

      const history = getHistory(sessionKey);
      const answer = await replyAsNewgold(history, text, {
        userName: body.userName,
        injectionHint: injection,
      });

      appendMessage(sessionKey, { role: "user", content: text });
      appendMessage(sessionKey, { role: "assistant", content: answer });

      const signals = qualifyLead(text, answer);

      res.json({
        reply: answer,
        sessionId: body.sessionId ?? null,
        lead: signals,
      });
    } catch (e) {
      logger.error("chat_error", { err: String(e) });
      res.status(500).json({ error: safeClientMessage(e) });
    }
  }
);
