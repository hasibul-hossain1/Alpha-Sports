import { StatusCodes } from "http-status-codes";
import { AppError } from "../errors/AppError.js";
import { getCurrentUser, type AuthUser } from "../modules/auth/auth.service.js";
import { catchAsync, type ApiHandler } from "../utils/catchAsync.js";

export type AuthLocals = { authUser: AuthUser };
export type AuthHandler = ApiHandler<AuthLocals>;

export const authMiddleware: AuthHandler = catchAsync<AuthLocals>(async (req, res, next) => {
  const user = await getCurrentUser(req.get("Authorization"));
  if (!user) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "AUTHENTICATION_REQUIRED", "A valid access token is required.");
  }

  res.locals.authUser = user;
  next();
});
