export type RuleSchedule = {
  startDate: string | null;
  endDate: string | null;
  daysOfWeek: readonly number[];
};

export type PriceRule = RuleSchedule & {
  slotId: string | null;
  price: number;
  priority: number;
  isActive: boolean;
};

// Dates are YYYY-MM-DD business dates, so string order is date order.

export function getPriority(rule: RuleSchedule): number {
  if (rule.startDate !== null || rule.endDate !== null) return 20;
  return rule.daysOfWeek.length > 0 ? 10 : 0;
}

export function schedulesOverlap(a: RuleSchedule, b: RuleSchedule): boolean {
  const datesOverlap =
    (a.startDate === null || b.endDate === null || a.startDate <= b.endDate) &&
    (b.startDate === null || a.endDate === null || b.startDate <= a.endDate);
  const weekdaysOverlap =
    a.daysOfWeek.length === 0 ||
    b.daysOfWeek.length === 0 ||
    a.daysOfWeek.some((day) => b.daysOfWeek.includes(day));
  return datesOverlap && weekdaysOverlap;
}

function matches(rule: PriceRule, slotId: string, businessDate: string): boolean {
  const weekday = new Date(`${businessDate}T00:00:00Z`).getUTCDay();
  return rule.isActive &&
    (rule.slotId === null || rule.slotId === slotId) &&
    (rule.startDate === null || rule.startDate <= businessDate) &&
    (rule.endDate === null || rule.endDate >= businessDate) &&
    (rule.daysOfWeek.length === 0 || rule.daysOfWeek.includes(weekday));
}

// The highest priority wins. On a tie, a rule for this slot beats a rule for every slot.
export function findPriceRule<Rule extends PriceRule>(
  rules: readonly Rule[],
  slotId: string,
  businessDate: string,
): Rule | undefined {
  return rules
    .filter((rule) => matches(rule, slotId, businessDate))
    .sort((a, b) => b.priority - a.priority || Number(b.slotId !== null) - Number(a.slotId !== null))[0];
}
