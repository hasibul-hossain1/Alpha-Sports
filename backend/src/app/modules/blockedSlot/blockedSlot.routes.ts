import { Router } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as blockedSlotController from "./blockedSlot.controller.js";

export const blockedSlotRouter: Router = Router();

blockedSlotRouter.use(authMiddleware, requireRole(UserRole.Staff, UserRole.Admin));

blockedSlotRouter.get("/", blockedSlotController.listBlockedSlots);
blockedSlotRouter.get("/overlaps", blockedSlotController.listOverlappingBookings);
blockedSlotRouter.post("/", blockedSlotController.createBlockedSlot);
blockedSlotRouter.delete("/:blockedSlotId", blockedSlotController.deleteBlockedSlot);
