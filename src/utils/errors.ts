export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
    public readonly publicMessage?: string
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function safeClientMessage(err: unknown): string {
  if (err instanceof AppError && err.publicMessage) {
    return err.publicMessage;
  }
  if (err instanceof AppError) {
    return err.message;
  }
  return "Произошла ошибка. Попробуйте позже или напишите менеджеру.";
}
