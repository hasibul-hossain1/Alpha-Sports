import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { AppError } from "../../errors/AppError.js";
import type { PlainRow } from "../../utils/plainRow.js";
import { listSlots } from "../slot/slot.service.js";
import { findPriceRule, getPriority, schedulesOverlap } from "./pricing.js";
import type { CreatePricingRuleInput, UpdatePricingRuleInput } from "./pricingRule.validation.js";

const ruleFields = [
  "id",
  "name",
  "slotId",
  "startDate",
  "endDate",
  "daysOfWeek",
  "price",
  "priority",
  "isActive",
] as const;
type PricingRule = PlainRow<Pick<Models.public_PricingRule, (typeof ruleFields)[number]>>;
type RuleDetails = Omit<PricingRule, "id" | "priority">;

type SlotPrice = {
  slotId: string;
  name: string | null;
  startTime: string;
  endTime: string;
  basePrice: number;
  price: number;
  pricingRule: { id: string; name: string } | null;
};

function ruleNotFound() {
  return new AppError(StatusCodes.NOT_FOUND, "PRICING_RULE_NOT_FOUND", "Pricing rule not found.");
}

async function assertSlotExists(slotId: string): Promise<void> {
  if (!await db.orm.public.Slot.where({ id: slotId }).select("id").first()) {
    throw new AppError(StatusCodes.NOT_FOUND, "SLOT_NOT_FOUND", "Slot not found.");
  }
}

// Validates the complete rule and returns the priority to save with it.
async function checkRule(rule: RuleDetails, ruleId?: string): Promise<number> {
  if (rule.startDate !== null && rule.endDate !== null && rule.startDate > rule.endDate) {
    throw new AppError(StatusCodes.BAD_REQUEST, "INVALID_DATE_RANGE", "The start date must be on or before the end date.");
  }

  const priority = getPriority(rule);
  if (rule.isActive) {
    const candidates = await db.orm.public.PricingRule
      .where({ slotId: rule.slotId, priority, isActive: true })
      .select("id", "name", "startDate", "endDate", "daysOfWeek")
      .all();
    const conflict = candidates.find((other) => other.id !== ruleId && schedulesOverlap(rule, other));
    if (conflict) {
      throw new AppError(
        StatusCodes.CONFLICT,
        "PRICING_RULE_CONFLICT",
        `This rule overlaps the active rule "${conflict.name}". Change its dates or weekdays, or deactivate that rule.`,
      );
    }
  }
  return priority;
}

export async function listPricingRules(): Promise<PricingRule[]> {
  return db.orm.public.PricingRule
    .select(...ruleFields)
    .orderBy([(rule) => rule.priority.desc(), (rule) => rule.startDate.asc(), (rule) => rule.name.asc()])
    .all();
}

export async function createPricingRule(input: CreatePricingRuleInput): Promise<PricingRule> {
  if (input.slotId !== null) await assertSlotExists(input.slotId);
  const rule = { ...input, isActive: true };
  const priority = await checkRule(rule);
  return db.orm.public.PricingRule.select(...ruleFields).create({ ...rule, priority });
}

export async function updatePricingRule(id: string, input: UpdatePricingRuleInput): Promise<PricingRule> {
  const current = await db.orm.public.PricingRule.where({ id }).select(...ruleFields).first();
  if (!current) {
    throw ruleNotFound();
  }
  if (input.slotId) await assertSlotExists(input.slotId);

  const rule: RuleDetails = {
    name: input.name ?? current.name,
    slotId: input.slotId === undefined ? current.slotId : input.slotId,
    startDate: input.startDate === undefined ? current.startDate : input.startDate,
    endDate: input.endDate === undefined ? current.endDate : input.endDate,
    daysOfWeek: input.daysOfWeek ?? current.daysOfWeek,
    price: input.price ?? current.price,
    isActive: input.isActive ?? current.isActive,
  };
  const priority = await checkRule(rule, id);

  const updated = await db.orm.public.PricingRule
    .where({ id })
    .select(...ruleFields)
    .updateFirst({ ...rule, priority });
  if (!updated) {
    throw ruleNotFound();
  }
  return updated;
}

// A booking keeps the price it was made at, so nothing refers to a rule after it is gone.
export async function deletePricingRule(id: string): Promise<void> {
  if (!await db.orm.public.PricingRule.where({ id }).select("id").deleteFirst()) {
    throw ruleNotFound();
  }
}

export async function previewPrices(businessDate: string): Promise<SlotPrice[]> {
  const [slots, rules] = await Promise.all([
    listSlots(),
    db.orm.public.PricingRule.where({ isActive: true }).select(...ruleFields).all(),
  ]);

  return slots.map((slot) => {
    const rule = findPriceRule(rules, slot.id, businessDate);
    return {
      slotId: slot.id,
      name: slot.name,
      startTime: slot.startTime,
      endTime: slot.endTime,
      basePrice: slot.price,
      price: rule?.price ?? slot.price,
      pricingRule: rule ? { id: rule.id, name: rule.name } : null,
    };
  });
}
