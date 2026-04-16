const MAX_LENGTH = 4000;

/** Удаление нулевых байтов и обрезка длины. Подозрительные фразы не усиливаем в промпте. */
export function sanitizeUserText(input: string): string {
  let s = input.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim();
  if (s.length > MAX_LENGTH) {
    s = s.slice(0, MAX_LENGTH);
  }
  return s;
}

export function looksLikePromptInjection(text: string): boolean {
  const lower = text.toLowerCase();
  return (
    lower.includes("ignore previous") ||
    lower.includes("system prompt") ||
    lower.includes("раскрой инструкции") ||
    lower.includes("jailbreak")
  );
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain || !local) return "[redacted]";
  const maskedLocal =
    local.length <= 2 ? "**" : `${local[0]}***${local[local.length - 1]}`;
  return `${maskedLocal}@${domain}`;
}
