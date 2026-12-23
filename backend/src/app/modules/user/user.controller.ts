import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as userService from "./user.service.js";
import { listUsersSchema, updateUserSchema, userParamsSchema } from "./user.validation.js";

export const listUsers: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = listUsersSchema.parse(req.query);
  const result = await userService.listUsers(input);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Users retrieved.",
    data: result,
  });
});

export const updateUser: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { userId } = userParamsSchema.parse(req.params);
  const input = updateUserSchema.parse(req.body);
  const user = await userService.updateUser(userId, input, res.locals.authUser.id);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "User updated.",
    data: { user },
  });
});
