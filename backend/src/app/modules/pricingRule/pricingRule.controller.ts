import { StatusCodes } from "http-status-codes";
import type { AuthHandler, AuthLocals } from "../../middleware/authMiddleware.js";
import { catchAsync } from "../../utils/catchAsync.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as pricingRuleService from "./pricingRule.service.js";
import {
  createPricingRuleSchema,
  pricePreviewSchema,
  pricingRuleParamsSchema,
  updatePricingRuleSchema,
} from "./pricingRule.validation.js";

export const listPricingRules: AuthHandler = catchAsync<AuthLocals>(async (_req, res) => {
  const pricingRules = await pricingRuleService.listPricingRules();
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Pricing rules retrieved.",
    data: { pricingRules },
  });
});

export const previewPrices: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { date } = pricePreviewSchema.parse(req.query);
  const slots = await pricingRuleService.previewPrices(date);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Prices retrieved.",
    data: { date, slots },
  });
});

export const createPricingRule: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const input = createPricingRuleSchema.parse(req.body);
  const pricingRule = await pricingRuleService.createPricingRule(input);
  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: "Pricing rule created.",
    data: { pricingRule },
  });
});

export const updatePricingRule: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { pricingRuleId } = pricingRuleParamsSchema.parse(req.params);
  const input = updatePricingRuleSchema.parse(req.body);
  const pricingRule = await pricingRuleService.updatePricingRule(pricingRuleId, input);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Pricing rule updated.",
    data: { pricingRule },
  });
});

export const deletePricingRule: AuthHandler = catchAsync<AuthLocals>(async (req, res) => {
  const { pricingRuleId } = pricingRuleParamsSchema.parse(req.params);
  await pricingRuleService.deletePricingRule(pricingRuleId);
  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: "Pricing rule deleted.",
    data: null,
  });
});
