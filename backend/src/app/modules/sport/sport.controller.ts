import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync, type ApiHandler } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as sportService from "./sport.service.js";
import { createSportSchema, sportParamsSchema, updateSportSchema } from "./sport.validation.js";

export const listSports: ApiHandler = catchAsync(async (_req, res) => {
  const sports = await sportService.listSports();
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Sports retrieved.",
    data: { sports },
  });
});

export const listSportsForManagement: AuthHandler = catchAsync<AuthLocals>(async (_req, res) => {
  const sports = await sportService.listSports(true);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Sports retrieved.",
    data: { sports },
  });
});

export const createSport: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = createSportSchema.parse(req.body);
  const sport = await sportService.createSport(input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Sport created.",
    data: { sport },
  });
});

export const updateSport: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { sportId } = sportParamsSchema.parse(req.params);
  const input = updateSportSchema.parse(req.body);
  const sport = await sportService.updateSport(sportId, input);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Sport updated.",
    data: { sport },
  });
});

export const deleteSport: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { sportId } = sportParamsSchema.parse(req.params);
  await sportService.deleteSport(sportId);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Sport deleted.",
    data: null,
  });
});
