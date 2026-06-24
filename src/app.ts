import express, { Application, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config/env";
import { httpLogStream } from "./config/logger";
import { notFound, errorHandler } from "./middleware/error.middleware";
import apiRoutes from "./routes";

/**
 * Express application factory. Keeps wiring (security, parsing, routing, error
 * handling) declarative and free of side effects so it can be imported by tests.
 */
export function createApp(): Application {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins.length ? env.corsOrigins : true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(compression());
  app.use(morgan(env.isProd ? "combined" : "dev", { stream: httpLogStream }));

  // Basic abuse protection on the API surface.
  app.use(
    env.apiPrefix,
    rateLimit({ windowMs: 60_000, max: 300, standardHeaders: true, legacyHeaders: false })
  );

  app.get("/health", (_req: Request, res: Response) =>
    res.json({ success: true, status: "ok", uptime: process.uptime() })
  );

  app.use(env.apiPrefix, apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
