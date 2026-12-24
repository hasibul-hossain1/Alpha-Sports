import { Router } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as bookingController from "./booking.controller.js";

export const bookingRouter: Router = Router();

const manageBookings = requireRole(UserRole.Staff, UserRole.Admin);

bookingRouter.get("/availability", bookingController.getAvailability);
bookingRouter.post("/", authMiddleware, bookingController.createBooking);
bookingRouter.get("/my", authMiddleware, bookingController.listMyBookings);
bookingRouter.get("/manage", authMiddleware, manageBookings, bookingController.listBookingsForManagement);
bookingRouter.get("/:bookingId", authMiddleware, bookingController.getBooking);
bookingRouter.patch("/:bookingId/cancel", authMiddleware, bookingController.cancelBooking);
bookingRouter.patch("/:bookingId/confirm", authMiddleware, manageBookings, bookingController.confirmBooking);
bookingRouter.patch("/:bookingId/complete", authMiddleware, manageBookings, bookingController.completeBooking);
