import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { apiLimiter } from "./middleware/rate-limit";
import { requireBotSecret } from "./middleware/auth";
import { chatRouter } from "./routes/chat";
import { vkRouter } from "./routes/vk";
import { logger } from "./utils/logger";
import { safeClientMessage } from "./utils/errors";

const app = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(
  cors({
    origin: env.ALLOWED_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/chat", requireBotSecret, apiLimiter, chatRouter);
app.use("/vk", vkRouter);

app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    logger.error("unhandled_error", { err: String(err) });
    res.status(500).json({ error: safeClientMessage(err) });
  }
);

app.listen(env.PORT, () => {
  logger.info(`server_listening`, { port: env.PORT, env: env.NODE_ENV });
});
