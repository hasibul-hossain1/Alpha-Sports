import type { RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../errors/AppError.js";

function limitRequests(limit: number): RequestHandler {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError(StatusCodes.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS", "Too many attempts. Try again later."));
    },
  });
}

export const credentialRateLimit: RequestHandler = limitRequests(20);
export const emailRateLimit: RequestHandler = limitRequests(5);
export const gatewayRateLimit: RequestHandler = limitRequests(100);
