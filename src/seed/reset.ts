import mongoose from "mongoose";
import { connectDatabase, disconnectDatabase } from "../config/db";
import { logger } from "../config/logger";

/** Drops the entire database. Destructive — for local/dev resets only. */
async function reset() {
  await connectDatabase();
  await mongoose.connection.dropDatabase();
  logger.info("Database dropped");
  await disconnectDatabase();
  process.exit(0);
}

reset().catch((err) => {
  logger.error(`Reset failed: ${(err as Error).message}`);
  process.exit(1);
});
