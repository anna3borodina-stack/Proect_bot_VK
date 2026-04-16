import { Router } from "express";
import { z } from "zod";
import { env, isVkConfigured } from "../config/env";
import {
  appendMessage,
  getHistory,
} from "../services/conversation";
import { replyAsNewgold } from "../services/openai";
import { qualifyLead } from "../services/lead-qualifier";
import { buildMainKeyboard, vkMessagesSend } from "../services/vk-api";
import { sanitizeUserText, looksLikePromptInjection } from "../utils/sanitize";
import { logger } from "../utils/logger";

export const vkRouter = Router();

const callbackSchema = z.object({
  type: z.string(),
  group_id: z.number().optional(),
  secret: z.string().optional(),
  object: z.any().optional(),
});

function parsePayload(raw: unknown): { cmd?: string } {
  if (raw == null) return {};
  if (typeof raw === "object" && "cmd" in raw && typeof (raw as { cmd: unknown }).cmd === "string") {
    return { cmd: (raw as { cmd: string }).cmd };
  }
  if (typeof raw === "string") {
    try {
      const j = JSON.parse(raw) as { cmd?: string };
      return { cmd: j.cmd };
    } catch {
      return {};
    }
  }
  return {};
}

function syntheticFromButton(cmd: string | undefined): string | null {
  switch (cmd) {
    case "consult":
      return "Здравствуйте! Хочу консультацию по украшениям NEWGOLD.";
    case "gift":
      return "Помогите подобрать подарок в NEWGOLD.";
    case "help":
      return "Нужна помощь с выбором украшения в NEWGOLD.";
    case "manager":
      return "Хочу связаться с менеджером NEWGOLD. Подскажите, как лучше передать контакты.";
    default:
      return null;
  }
}

vkRouter.post("/callback", async (req, res) => {
  if (!isVkConfigured()) {
    res.status(503).send("VK не настроен");
    return;
  }

  const parsed = callbackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).send("bad request");
    return;
  }

  const body = parsed.data;
  if (env.VK_CALLBACK_SECRET && body.secret !== env.VK_CALLBACK_SECRET) {
    res.status(403).send("forbidden");
    return;
  }

  if (body.type === "confirmation") {
    if (body.group_id != null && env.VK_GROUP_ID != null && body.group_id !== env.VK_GROUP_ID) {
      res.status(403).send("forbidden");
      return;
    }
    res.send(env.VK_CONFIRMATION_CODE ?? "");
    return;
  }

  if (body.type === "message_new" && body.object && typeof body.object === "object") {
    const obj = body.object as {
      message?: {
        text?: string;
        peer_id?: number;
        from_id?: number;
        out?: number;
      };
    };
    const msg = obj.message;
    if (!msg?.peer_id || msg.out === 1) {
      res.send("ok");
      return;
    }

    const peerId = msg.peer_id;
    const key = `vk:${peerId}`;
    const textRaw = (msg.text ?? "").trim();
    if (!textRaw) {
      res.send("ok");
      return;
    }

    const text = sanitizeUserText(textRaw);
    const injection = looksLikePromptInjection(textRaw);
    if (injection) {
      logger.warn("vk_possible_prompt_injection", { peerId });
    }

    try {
      const history = getHistory(key);
      const answer = await replyAsNewgold(history, text, { injectionHint: injection });
      appendMessage(key, { role: "user", content: text });
      appendMessage(key, { role: "assistant", content: answer });
      const lead = qualifyLead(text, answer);
      logger.debug("vk_lead", { peerId, suggestHandoff: lead.suggestHandoff });

      await vkMessagesSend({
        peerId,
        message: answer,
        keyboard: buildMainKeyboard(),
      });
    } catch (e) {
      logger.error("vk_message_new_error", { err: String(e), peerId });
      try {
        await vkMessagesSend({
          peerId,
          message:
            `Извините, сейчас не получилось ответить. Напишите позже или на ${env.MANAGER_EMAIL}.`,
          keyboard: buildMainKeyboard(),
        });
      } catch (sendErr) {
        logger.error("vk_fallback_send_failed", { err: String(sendErr) });
      }
    }

    res.send("ok");
    return;
  }

  if (body.type === "message_event" && body.object && typeof body.object === "object") {
    const obj = body.object as {
      peer_id?: number;
      payload?: unknown;
    };
    const peerId = obj.peer_id;
    if (!peerId) {
      res.send("ok");
      return;
    }

    const { cmd } = parsePayload(obj.payload);
    const synthetic = syntheticFromButton(cmd);
    const key = `vk:${peerId}`;

    try {
      if (synthetic) {
        const history = getHistory(key);
        const answer = await replyAsNewgold(history, synthetic, {});
        appendMessage(key, { role: "user", content: synthetic });
        appendMessage(key, { role: "assistant", content: answer });
        await vkMessagesSend({
          peerId,
          message: answer,
          keyboard: buildMainKeyboard(),
        });
      } else {
        await vkMessagesSend({
          peerId,
          message:
            "Выберите сценарий на клавиатуре или напишите вопрос текстом — я помогу с NEWGOLD 💛",
          keyboard: buildMainKeyboard(),
        });
      }
    } catch (e) {
      logger.error("vk_message_event_error", { err: String(e), peerId });
    }

    res.send("ok");
    return;
  }

  res.send("ok");
});
