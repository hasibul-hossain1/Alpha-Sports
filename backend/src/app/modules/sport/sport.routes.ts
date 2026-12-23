import { Router } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as sportController from "./sport.controller.js";

export const sportRouter: Router = Router();

const manageSports = requireRole(UserRole.Staff, UserRole.Admin);

sportRouter.get("/", sportController.listSports);
sportRouter.get("/manage", authMiddleware, manageSports, sportController.listSportsForManagement);
sportRouter.post("/", authMiddleware, manageSports, sportController.createSport);
sportRouter.patch("/:sportId", authMiddleware, manageSports, sportController.updateSport);
sportRouter.delete("/:sportId", authMiddleware, manageSports, sportController.deleteSport);
