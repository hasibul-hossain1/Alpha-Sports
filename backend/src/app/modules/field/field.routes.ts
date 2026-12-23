import { Router } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as fieldController from "./field.controller.js";

export const fieldRouter: Router = Router();

fieldRouter.get("/", fieldController.getFieldSettings);
fieldRouter.patch("/", authMiddleware, requireRole(UserRole.Admin), fieldController.updateFieldSettings);
