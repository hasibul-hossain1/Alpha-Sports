import { Router } from "express";
import { UserRole } from "../../../prisma/enums.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { requireRole } from "../../middleware/requireRole.js";
import * as pricingRuleController from "./pricingRule.controller.js";

export const pricingRuleRouter: Router = Router();

pricingRuleRouter.use(authMiddleware, requireRole(UserRole.Admin));

pricingRuleRouter.get("/", pricingRuleController.listPricingRules);
pricingRuleRouter.get("/preview", pricingRuleController.previewPrices);
pricingRuleRouter.post("/", pricingRuleController.createPricingRule);
pricingRuleRouter.patch("/:pricingRuleId", pricingRuleController.updatePricingRule);
pricingRuleRouter.delete("/:pricingRuleId", pricingRuleController.deletePricingRule);
