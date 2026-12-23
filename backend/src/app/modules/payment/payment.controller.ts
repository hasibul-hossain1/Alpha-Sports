import { StatusCodes } from "http-status-codes";
import type { RequestHandler } from "express";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as paymentService from "./payment.service.js";
import {
  bookingPaymentsParamsSchema,
  paymentParamsSchema,
  recordPaymentSchema,
  refundPaymentSchema,
  submitPaymentSchema,
  verifyPaymentSchema,
} from "./payment.validation.js";

export const getPaymentInfo: RequestHandler = (_req, res) => {
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Payment details retrieved.",
    data: paymentService.getPaymentInfo(),
  });
};

export const getBookingPayments: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { bookingId } = bookingPaymentsParamsSchema.parse(req.params);
  const result = await paymentService.getBookingPayments(bookingId, res.locals.authUser);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Payments retrieved.",
    data: result,
  });
});

export const submitPayment: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = submitPaymentSchema.parse(req.body);
  const result = await paymentService.submitPayment(input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Payment submitted for checking.",
    data: result,
  });
});

export const listPendingPayments: AuthHandler = catchAsync<AuthLocals>(async (_req, res) => {
  const payments = await paymentService.listPendingPayments();
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Payments retrieved.",
    data: { payments },
  });
});

export const recordPayment: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = recordPaymentSchema.parse(req.body);
  const result = await paymentService.recordPayment(input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Payment recorded.",
    data: result,
  });
});

export const verifyPayment: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { paymentId } = paymentParamsSchema.parse(req.params);
  const input = verifyPaymentSchema.parse(req.body ?? {});
  const result = await paymentService.verifyPayment(paymentId, input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Payment verified.",
    data: result,
  });
});

export const rejectPayment: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { paymentId } = paymentParamsSchema.parse(req.params);
  const result = await paymentService.rejectPayment(paymentId, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Payment rejected.",
    data: result,
  });
});

export const listRefundsDue: AuthHandler = catchAsync<AuthLocals>(async (_req, res) => {
  const bookings = await paymentService.listRefundsDue();
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Refunds retrieved.",
    data: { bookings },
  });
});

export const refundPayment: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = refundPaymentSchema.parse(req.body);
  const result = await paymentService.refundPayment(input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Refund recorded.",
    data: result,
  });
});
