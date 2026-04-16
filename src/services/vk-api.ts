import { env } from "../config/env";

const VK_API = "https://api.vk.com/method";
const API_VERSION = "5.199";

export type VkKeyboard = {
  one_time: boolean;
  buttons: { action: VkAction; color?: VkButtonColor }[][];
};

type VkAction =
  | { type: "text"; label: string; payload: string }
  | { type: "open_link"; label: string; link: string };

type VkButtonColor = "primary" | "secondary" | "negative" | "positive";

function payload(cmd: string): string {
  return JSON.stringify({ cmd });
}

/** Основные кнопки сценариев + сайт. */
export function buildMainKeyboard(): VkKeyboard {
  return {
    one_time: false,
    buttons: [
      [
        {
          action: { type: "text", label: "Консультация", payload: payload("consult") },
          color: "secondary",
        },
        {
          action: { type: "text", label: "Подбор подарка", payload: payload("gift") },
          color: "secondary",
        },
      ],
      [
        {
          action: { type: "text", label: "Помощь с выбором", payload: payload("help") },
          color: "secondary",
        },
        {
          action: {
            type: "text",
            label: "Связаться с менеджером",
            payload: payload("manager"),
          },
          color: "primary",
        },
      ],
      [
        {
          action: {
            type: "open_link",
            label: "Перейти на сайт",
            link: "https://newgold.ru/",
          },
        },
      ],
    ],
  };
}

export async function vkMessagesSend(params: {
  peerId: number;
  message: string;
  keyboard?: VkKeyboard;
}): Promise<void> {
  if (!env.VK_API_TOKEN) {
    throw new Error("VK_API_TOKEN не задан");
  }
  const body = new URLSearchParams({
    access_token: env.VK_API_TOKEN,
    v: API_VERSION,
    random_id: String(Math.floor(Math.random() * 2 ** 31)),
    peer_id: String(params.peerId),
    message: params.message,
  });
  if (params.keyboard) {
    body.set("keyboard", JSON.stringify(params.keyboard));
  }

  const res = await fetch(`${VK_API}/messages.send`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = (await res.json()) as {
    response?: number;
    error?: { error_msg: string; error_code: number };
  };
  if (json.error) {
    throw new Error(`VK API: ${json.error.error_msg} (${json.error.error_code})`);
  }
}
