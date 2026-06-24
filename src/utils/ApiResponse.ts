import { Response } from "express";

/**
 * Uniform success-envelope helper so every endpoint returns the same shape:
 *   { success, message, data, meta? }
 * The frontend's axios layer relies on this contract.
 */
export const ApiResponse = {
  ok<T>(res: Response, data: T, message = "OK", meta?: unknown) {
    return res.status(200).json({ success: true, message, data, ...(meta ? { meta } : {}) });
  },
  created<T>(res: Response, data: T, message = "Created") {
    return res.status(201).json({ success: true, message, data });
  },
  noContent(res: Response) {
    return res.status(204).send();
  },
  /** For paginated payloads where data is the array and meta the page info. */
  paginated<T>(res: Response, items: T[], meta: unknown, message = "OK") {
    return res.status(200).json({ success: true, message, data: items, meta });
  },
};
