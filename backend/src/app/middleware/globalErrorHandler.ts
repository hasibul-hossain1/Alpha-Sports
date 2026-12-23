import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { StatusCodes } from "http-status-codes";
import { AppError } from "../errors/AppError.js";
import { sendResponse } from "../utils/sendResponse.js";

function isUniqueViolation(error: unknown): boolean {
  for (let cause: unknown = error; cause instanceof Error; cause = cause.cause) {
    if (("sqlState" in cause && cause.sqlState === "23505") ||
        ("code" in cause && cause.code === "23505")) {
      return true;
    }
  }
  return false;
}

function toAppError(error: unknown) {
  if (error instanceof AppError) {
    return error;
  }
  if (error instanceof Error && "type" in error) {
    if (error.type === "entity.parse.failed") {
      return new AppError(StatusCodes.BAD_REQUEST, "INVALID_JSON", "Send a valid JSON request body.");
    }
    if (error.type === "entity.too.large") {
      return new AppError(StatusCodes.REQUEST_TOO_LONG, "BODY_TOO_LARGE", "The request body is too large.");
    }
  }
  if (isUniqueViolation(error)) {
    return new AppError(StatusCodes.CONFLICT, "CONFLICT", "A record with these details already exists.");
  }

  console.error("API request failed", error instanceof Error ? error.name : "UnknownError");
  return new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "The request could not be completed.");
}

export const globalErrorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    sendResponse(res, {
      statusCode: StatusCodes.BAD_REQUEST,
      success: false,
      message: "Check the request fields.",
      error: {
        code: "INVALID_REQUEST",
        details: error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
    return;
  }

  const appError = toAppError(error);
  if (appError.code === "AUTHENTICATION_REQUIRED") {
    res.setHeader("WWW-Authenticate", "Bearer");
  }
  sendResponse(res, {
    statusCode: appError.statusCode,
    success: false,
    message: appError.message,
    error: { code: appError.code },
  });
};
