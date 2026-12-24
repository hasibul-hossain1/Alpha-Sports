import { StatusCodes } from "http-status-codes";
import type { RequestHandler } from "express";
import { AppError } from "../../errors/AppError.js";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { getFrontendUrl } from "../../utils/getFrontendUrl.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as paymentService from "./payment.service.js";
import {
  bookingPaymentsParamsSchema,
  gatewayCallbackSchema,
  gatewayReturnParamsSchema,
  listPaymentsSchema,
  paymentParamsSchema,
  recordCashSchema,
  refundPaymentSchema,
  startGatewayPaymentSchema,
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

export const listPayments: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = listPaymentsSchema.parse(req.query);
  const result = await paymentService.listPayments(input);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Payments retrieved.",
    data: result,
  });
});

export const startGatewayPayment: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = startGatewayPaymentSchema.parse(req.body);
  const result = await paymentService.startGatewayPayment(input, res.locals.authUser);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Payment started.",
    data: result,
  });
});

// SSLCommerz sends the customer's browser here. Every result ends on the booking's page on the website.
export const returnFromGateway: RequestHandler = catchAsync(async (req, res) => {
  const { result } = gatewayReturnParamsSchema.parse(req.params);
  const { val_id, value_a } = gatewayCallbackSchema.parse(req.body ?? {});
  const frontendUrl = getFrontendUrl();
  if (!frontendUrl) {
    throw new AppError(StatusCodes.INTERNAL_SERVER_ERROR, "WEBSITE_NOT_SET", "The website address is not set.");
  }

  const outcome = await paymentService.finishGatewayPayment(result, val_id);
  const page = new URL(value_a ? `/dashboard/bookings/${value_a}` : "/dashboard/bookings", frontendUrl);
  page.searchParams.set("payment", outcome);
  res.redirect(StatusCodes.SEE_OTHER, page.href);
});

export const receiveGatewayNotice: RequestHandler = catchAsync(async (req, res) => {
  const { val_id } = gatewayCallbackSchema.parse(req.body ?? {});
  // A notice about a failed payment has no validation ID.
  if (val_id) {
    await paymentService.recordGatewayPayment(val_id);
  }
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Notice received.",
    data: null,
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

export const recordCash: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = recordCashSchema.parse(req.body);
  const result = await paymentService.recordCash(input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Payment recorded.",
    data: result,
  });
});

export const verifyPayment: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { paymentId } = paymentParamsSchema.parse(req.params);
  const result = await paymentService.verifyPayment(paymentId, res.locals.authUser.id);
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
