import { StatusCodes } from "http-status-codes";
import type { UserRole } from "../../prisma/enums.js";
import { AppError } from "../errors/AppError.js";
import type { AuthHandler } from "./authMiddleware.js";

export function requireRole(...allowedRoles: UserRole[]): AuthHandler {
  return (_req, res, next) => {
    const user = res.locals.authUser;
    if (!user) {
      next(new AppError(StatusCodes.UNAUTHORIZED, "AUTHENTICATION_REQUIRED", "A valid access token is required."));
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      next(new AppError(StatusCodes.FORBIDDEN, "FORBIDDEN", "Your role cannot perform this action."));
      return;
    }

    next();
  };
}
