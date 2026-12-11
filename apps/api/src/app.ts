import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config";
import { authenticate } from "./middleware/auth";
import { errorHandler, notFoundHandler } from "./middleware/error";
import authRoutes from "./routes/auth";
import usersRoutes from "./routes/users";
import projectsRoutes from "./routes/projects";
import boardsRoutes from "./routes/boards";
import cardsRoutes from "./routes/cards";
import notificationsRoutes from "./routes/notifications";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: config.clientOrigin,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", authRoutes);

  app.use("/api", authenticate);
  app.use("/api", usersRoutes);
  app.use("/api", projectsRoutes);
  app.use("/api", boardsRoutes);
  app.use("/api", cardsRoutes);
  app.use("/api", notificationsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
