import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync, type ApiHandler } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as fieldService from "./field.service.js";
import { updateFieldSchema } from "./field.validation.js";

export const getFieldSettings: ApiHandler = catchAsync(async (_req, res) => {
  const field = await fieldService.getFieldSettings();
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Field settings retrieved.",
    data: { field },
  });
});

export const updateFieldSettings: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = updateFieldSchema.parse(req.body);
  const field = await fieldService.updateFieldSettings(input);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Field settings updated.",
    data: { field },
  });
});
