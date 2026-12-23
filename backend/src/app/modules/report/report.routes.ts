import { Router } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as reportController from "./report.controller.js";

export const reportRouter: Router = Router();

reportRouter.get("/", authMiddleware, requireRole(UserRole.Admin), reportController.getReport);
