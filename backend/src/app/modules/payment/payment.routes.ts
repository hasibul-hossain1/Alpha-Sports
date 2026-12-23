import { Router } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as paymentController from "./payment.controller.js";

export const paymentRouter: Router = Router();

const managePayments = requireRole(UserRole.Staff, UserRole.Admin);
const manageRefunds = requireRole(UserRole.Admin);

paymentRouter.get("/info", paymentController.getPaymentInfo);
paymentRouter.get("/booking/:bookingId", authMiddleware, paymentController.getBookingPayments);
paymentRouter.post("/submit", authMiddleware, paymentController.submitPayment);
paymentRouter.get("/pending", authMiddleware, managePayments, paymentController.listPendingPayments);
paymentRouter.post("/record", authMiddleware, managePayments, paymentController.recordPayment);
paymentRouter.patch("/:paymentId/verify", authMiddleware, managePayments, paymentController.verifyPayment);
paymentRouter.patch("/:paymentId/reject", authMiddleware, managePayments, paymentController.rejectPayment);
paymentRouter.get("/refunds-due", authMiddleware, manageRefunds, paymentController.listRefundsDue);
paymentRouter.post("/refund", authMiddleware, manageRefunds, paymentController.refundPayment);
