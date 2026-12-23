import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as reportService from "./report.service.js";
import { reportSchema } from "./report.validation.js";

export const getReport: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = reportSchema.parse(req.query);
  const report = await reportService.getReport(input);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Report retrieved.",
    data: { report },
  });
});
