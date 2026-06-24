import mongoose from "mongoose";
import { env } from "./env";
import { logger } from "./logger";

/**
 * Single, reusable MongoDB connection.
 * Connection options & lifecycle hooks live here so the rest of the app
 * just calls `connectDatabase()` / `disconnectDatabase()`.
 */
export async function connectDatabase(): Promise<typeof mongoose> {
  mongoose.set("strictQuery", true);

  mongoose.connection.on("connected", () => logger.info("MongoDB connected"));
  mongoose.connection.on("error", (err) => logger.error(`MongoDB error: ${err.message}`));
  mongoose.connection.on("disconnected", () => logger.warn("MongoDB disconnected"));

  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 15000,
    autoIndex: !env.isProd,
  });

  return mongoose;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.connection.close();
}
