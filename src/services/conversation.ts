import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";

export type StoredMessage = { role: "user" | "assistant"; content: string };

const MAX_MESSAGES = 24;

const store = new Map<string, StoredMessage[]>();

export function getHistory(key: string): StoredMessage[] {
  return store.get(key) ?? [];
}

export function appendMessage(key: string, msg: StoredMessage): void {
  const list = [...(store.get(key) ?? []), msg];
  const trimmed =
    list.length > MAX_MESSAGES ? list.slice(list.length - MAX_MESSAGES) : list;
  store.set(key, trimmed);
}

export function toOpenAIMessages(
  history: StoredMessage[]
): ChatCompletionMessageParam[] {
  return history.map((m) => ({
    role: m.role,
    content: m.content,
  }));
}
