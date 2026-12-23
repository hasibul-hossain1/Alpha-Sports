import { Router } from "express";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { credentialRateLimit } from "../../middleware/rateLimitMiddleware.js";
import * as authController from "./auth.controller.js";

export const authRouter: Router = Router();

authRouter.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

authRouter.post("/sign-up", credentialRateLimit, authController.signUp);
authRouter.post("/sign-in", credentialRateLimit, authController.signIn);
authRouter.post("/google", credentialRateLimit, authController.signInWithGoogle);
authRouter.post("/google/link", credentialRateLimit, authMiddleware, authController.linkGoogle);
authRouter.get("/me", authMiddleware, authController.getMe);
authRouter.post("/sign-out", authController.signOut);
