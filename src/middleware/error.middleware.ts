import { Request, Response, NextFunction } from "express";
import { MongoServerError } from "mongodb";
import { Error as MongooseError } from "mongoose";
import { ApiError } from "../utils/ApiError";
import { env } from "../config/env";
import { logger } from "../config/logger";

/** 404 handler for unmatched routes. */
export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Central error translator. Normalises ApiError, Mongoose validation/cast and
 * Mongo duplicate-key errors into the standard JSON error envelope.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  let statusCode = 500;
  let message = "Internal server error";
  let details: unknown;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof MongooseError.ValidationError) {
    statusCode = 422;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof MongooseError.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${String(err.value)}`;
  } else if ((err as MongoServerError)?.code === 11000) {
    statusCode = 409;
    const keys = Object.keys((err as MongoServerError).keyValue ?? {});
    message = `Duplicate value for: ${keys.join(", ")}`;
  } else if (err instanceof Error) {
    message = err.message;
  }

  if (statusCode >= 500) {
    logger.error(`${statusCode} ${message}`, { stack: (err as Error)?.stack });
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { errors: details } : {}),
    ...(env.isProd ? {} : { stack: (err as Error)?.stack }),
  });
}
