import { Router } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as userController from "./user.controller.js";

export const userRouter: Router = Router();

userRouter.use(authMiddleware, requireRole(UserRole.Admin));

userRouter.get("/", userController.listUsers);
userRouter.patch("/:userId", userController.updateUser);
