import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync, type ApiHandler } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as authService from "./auth.service.js";
import {
  forgotPasswordSchema,
  googleLinkSchema,
  googleSignInSchema,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  verifyEmailSchema,
} from "./auth.validation.js";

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

export const verifyEmail: ApiHandler = catchAsync(async (req, res) => {
  const { token } = verifyEmailSchema.parse(req.body);
  await authService.verifyEmail(token);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Email verified.",
    data: null,
  });
});

export const resendVerificationEmail: AuthHandler = catchAsync<AuthLocals>(async (_req, res) => {
  await authService.resendVerificationEmail(res.locals.authUser);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Verification email sent.",
    data: null,
  });
});

export const forgotPassword: ApiHandler = catchAsync(async (req, res) => {
  const { email } = forgotPasswordSchema.parse(req.body);
  authService.requestPasswordReset(email);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "If the account exists, a reset link has been sent.",
    data: null,
  });
});

export const resetPassword: ApiHandler = catchAsync(async (req, res) => {
  await authService.resetPassword(resetPasswordSchema.parse(req.body));
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Password changed. Sign in with the new password.",
    data: null,
  });
});
