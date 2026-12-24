import { Router, urlencoded } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { gatewayRateLimit } from "../../middleware/rateLimitMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as paymentController from "./payment.controller.js";

export const paymentRouter: Router = Router();

const managePayments = requireRole(UserRole.Staff, UserRole.Admin);
const adminOnly = requireRole(UserRole.Admin);
const readForm = urlencoded({ extended: false });

paymentRouter.get("/", authMiddleware, adminOnly, paymentController.listPayments);
paymentRouter.get("/info", paymentController.getPaymentInfo);
paymentRouter.get("/booking/:bookingId", authMiddleware, paymentController.getBookingPayments);

paymentRouter.post("/gateway/start", authMiddleware, paymentController.startGatewayPayment);
// SSLCommerz posts forms to these two, so they have no signed-in user.
paymentRouter.post("/gateway/return/:result", gatewayRateLimit, readForm, paymentController.returnFromGateway);
paymentRouter.post("/gateway/ipn", gatewayRateLimit, readForm, paymentController.receiveGatewayNotice);

paymentRouter.get("/pending", authMiddleware, managePayments, paymentController.listPendingPayments);
paymentRouter.post("/record", authMiddleware, managePayments, paymentController.recordCash);
paymentRouter.patch("/:paymentId/verify", authMiddleware, managePayments, paymentController.verifyPayment);
paymentRouter.patch("/:paymentId/reject", authMiddleware, managePayments, paymentController.rejectPayment);
paymentRouter.get("/refunds-due", authMiddleware, adminOnly, paymentController.listRefundsDue);
paymentRouter.post("/refund", authMiddleware, adminOnly, paymentController.refundPayment);
