import winston from "winston";
import { env } from "./env";

/**
 * Application-wide structured logger.
 * Swap transports here (file, Datadog, CloudWatch …) without touching call-sites.
 */
const { combine, timestamp, printf, colorize, json } = winston.format;

const devFormat = combine(
  colorize(),
  timestamp({ format: "HH:mm:ss" }),
  printf(({ level, message, timestamp: ts, ...meta }) => {
    const rest = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
    return `${ts} ${level}: ${message}${rest}`;
  })
);

export const logger = winston.createLogger({
  level: env.isProd ? "info" : "debug",
  format: env.isProd ? combine(timestamp(), json()) : devFormat,
  transports: [new winston.transports.Console()],
});

/** Morgan-compatible stream so HTTP logs flow through winston. */
export const httpLogStream = {
  write: (message: string) => logger.http?.(message.trim()) ?? logger.info(message.trim()),
};
