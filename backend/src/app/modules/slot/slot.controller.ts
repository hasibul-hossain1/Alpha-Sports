import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync, type ApiHandler } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as slotService from "./slot.service.js";
import { createSlotSchema, generateSlotsSchema, slotParamsSchema, updateSlotSchema } from "./slot.validation.js";

export const listSlots: ApiHandler = catchAsync(async (_req, res) => {
  const slots = await slotService.listSlots();
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Slots retrieved.",
    data: { slots },
  });
});

export const listSlotsForManagement: AuthHandler = catchAsync<AuthLocals>(async (_req, res) => {
  const slots = await slotService.listSlotsForManagement();
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Slots retrieved.",
    data: { slots },
  });
});

export const createSlot: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = createSlotSchema.parse(req.body);
  const slot = await slotService.createSlot(input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Slot created.",
    data: { slot },
  });
});

export const generateSlots: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = generateSlotsSchema.parse(req.body);
  const result = await slotService.generateSlots(input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Slots generated.",
    data: result,
  });
});

export const updateSlot: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { slotId } = slotParamsSchema.parse(req.params);
  const input = updateSlotSchema.parse(req.body);
  const slot = await slotService.updateSlot(slotId, input);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Slot updated.",
    data: { slot },
  });
});
