import type { RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../errors/AppError.js";

export const credentialRateLimit: RequestHandler = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError(StatusCodes.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS", "Too many attempts. Try again later."));
  },
});
