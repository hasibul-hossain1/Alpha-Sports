import { Router } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as slotController from "./slot.controller.js";

export const slotRouter: Router = Router();

const manageSlots = requireRole(UserRole.Staff, UserRole.Admin);

slotRouter.get("/", slotController.listSlots);
slotRouter.get("/manage", authMiddleware, manageSlots, slotController.listSlotsForManagement);
slotRouter.post("/", authMiddleware, manageSlots, slotController.createSlot);
slotRouter.post("/generate", authMiddleware, manageSlots, slotController.generateSlots);
slotRouter.patch("/:slotId", authMiddleware, manageSlots, slotController.updateSlot);
