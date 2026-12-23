import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as blockedSlotService from "./blockedSlot.service.js";
import { blockedSlotParamsSchema, createBlockedSlotSchema, periodSchema } from "./blockedSlot.validation.js";

export const listBlockedSlots: AuthHandler = catchAsync<AuthLocals>(async (_req, res) => {
  const blockedSlots = await blockedSlotService.listBlockedSlots();
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Blocked times retrieved.",
    data: { blockedSlots },
  });
});

export const listOverlappingBookings: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const period = periodSchema.parse(req.query);
  const bookings = await blockedSlotService.listOverlappingBookings(period);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Overlapping bookings retrieved.",
    data: { bookings },
  });
});

export const createBlockedSlot: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = createBlockedSlotSchema.parse(req.body);
  const result = await blockedSlotService.createBlockedSlot(input);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Time blocked.",
    data: result,
  });
});

export const deleteBlockedSlot: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { blockedSlotId } = blockedSlotParamsSchema.parse(req.params);
  await blockedSlotService.deleteBlockedSlot(blockedSlotId);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Time unblocked.",
    data: null,
  });
});
