/** Эвристика: нужно ли усилить сценарий передачи менеджеру (без второго вызова LLM). */
export type LeadSignal = {
  suggestHandoff: boolean;
  reasons: string[];
};

const READY = [
  "готов купить",
  "хочу купить",
  "оформить заказ",
  "оформляю заказ",
  "куплю",
  "беру",
  "забронируйте",
  "оплатить",
  "счёт",
  "счет",
  "менеджер",
  "свяжите",
  "перезвоните",
];

const DOUBT = [
  "сомневаюсь",
  "не уверен",
  "не уверена",
  "помогите окончательно",
  "сложно выбрать",
  "не могу определиться",
];

export function qualifyLead(
  userText: string,
  assistantText: string
): LeadSignal {
  const u = userText.toLowerCase();
  const a = assistantText.toLowerCase();
  const reasons: string[] = [];

  if (READY.some((k) => u.includes(k))) {
    reasons.push("intent_purchase_or_manager");
  }
  if (DOUBT.some((k) => u.includes(k))) {
    reasons.push("doubt");
  }
  if (a.includes("менеджер") && (a.includes("email") || a.includes("почт"))) {
    reasons.push("assistant_suggests_contact");
  }

  return {
    suggestHandoff: reasons.length > 0,
    reasons,
  };
}
