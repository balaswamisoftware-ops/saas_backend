import { Request, Response, NextFunction } from "express";
import { ZodSchema, ZodError } from "zod";
import { ApiError } from "../utils/ApiError";

type Source = "body" | "query" | "params";

/**
 * Validates (and coerces) a request part against a Zod schema. The parsed,
 * typed value replaces the raw input so controllers receive clean data.
 */
export function validate(schema: ZodSchema, source: Source = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse(req[source]);
      // req.query is a getter in some setups — assign defensively.
      (req as unknown as Record<string, unknown>)[source] = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
        return next(ApiError.unprocessable("Validation failed", details));
      }
      next(err);
    }
  };
}
