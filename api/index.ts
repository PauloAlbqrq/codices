import { json, Router } from "express";
import authRouter from "./auth";
import { commentsRouter, postCommentsRouter } from "./comments";
import handlesRouter from "./handles";
import notificationsRouter from "./notifications";
import postsRouter from "./posts";
import profilesRouter from "./profiles";
import uploadsRouter from "./uploads";
import meRouter from "./user";
import { errorHandler } from "@/lib/http";

const api = Router();

api.use(json({ limit: "1mb" }));

api.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

api.use("/auth", authRouter);
api.use("/me", meRouter);
api.use("/profiles", profilesRouter);
api.use("/posts", postsRouter);
api.use("/posts", postCommentsRouter);
api.use("/comments", commentsRouter);
api.use("/notifications", notificationsRouter);
api.use("/handles", handlesRouter);
api.use("/uploads", uploadsRouter);

api.use((_req, res) => {
  res.status(404).json({ error: "Rota não encontrada" });
});

api.use(errorHandler);

export default api;
