import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync, type ApiHandler } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as authService from "./auth.service.js";
import { googleLinkSchema, googleSignInSchema, signInSchema, signUpSchema } from "./auth.validation.js";

export const signUp: ApiHandler = catchAsync(async (req, res) => {
  const user = await authService.signUp(signUpSchema.parse(req.body));
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Account created.",
    data: { user },
  });
});

export const signIn: ApiHandler = catchAsync(async (req, res) => {
  const session = await authService.signIn(signInSchema.parse(req.body));
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Signed in.",
    data: session,
  });
});

export const signInWithGoogle: ApiHandler = catchAsync(async (req, res) => {
  const session = await authService.signInWithGoogle(googleSignInSchema.parse(req.body));
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Signed in with Google.",
    data: session,
  });
});

export const linkGoogle: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { credential } = googleLinkSchema.parse(req.body);
  const user = await authService.linkGoogle(res.locals.authUser, credential);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Google account linked.",
    data: { user },
  });
});

export const getMe: AuthHandler = (_req, res) => {
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Profile retrieved.",
    data: { user: res.locals.authUser },
  });
};

export const signOut: ApiHandler = catchAsync(async (req, res) => {
  await authService.signOut(req.get("Authorization"));
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Signed out.",
    data: null,
  });
});
