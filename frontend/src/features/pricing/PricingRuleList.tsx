"use client";

import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ActiveSwitch } from "@/components/data/ActiveSwitch";
import { DataTable, type Column } from "@/components/data/DataTable";
import { ListState } from "@/components/data/ListState";
import { FormDialog } from "@/components/form/FormDialog";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useListSlotsQuery } from "@/features/slot/slotApi";
import { formatTimeOfDay } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { PricePreview } from "./PricePreview";
import {
  useDeletePricingRuleMutation,
  useListPricingRulesQuery,
  useUpdatePricingRuleMutation,
  type PricingRule,
} from "./pricingApi";
import { PricingRuleForm } from "./PricingRuleForm";
import { describeSchedule } from "./schedule";

const columns: Column<PricingRule>[] = [
  { header: "Name", cell: (rule) => <span className="font-medium">{rule.name}</span> },
  { header: "Slot", cell: (rule) => <SlotName slotId={rule.slotId} /> },
  { header: "When", cell: describeSchedule },
  { header: "Price", isNumber: true, cell: (rule) => formatMoney(rule.price) },
  { header: "In use", cell: (rule) => <UseSwitch rule={rule} /> },
  { header: "Change", cell: (rule) => <RuleActions rule={rule} /> },
];

export function PricingRuleList() {
  const query = useListPricingRulesQuery();
  return (
    <>
      <PageHeader title="Special prices" description="Prices for some days or times. Other bookings use the slot's price.">
        <FormDialog trigger={<Button>Add special price</Button>} title="Add special price">
          {(close) => <PricingRuleForm onDone={close} />}
        </FormDialog>
      </PageHeader>
      <ListState
        query={query}
        empty={{ title: "No special prices", description: "Add one for weekends, evenings, or a holiday." }}
      >
        {(rules) => <DataTable label="Special prices" columns={columns} rows={rules} />}
      </ListState>
      <PricePreview />
    </>
  );
}

function SlotName({ slotId }: { slotId: string | null }) {
  const { data: slots } = useListSlotsQuery();
  if (slotId === null) return "Every slot";
  const slot = slots?.find(({ id }) => id === slotId);
  return slot ? `${formatTimeOfDay(slot.startTime)} to ${formatTimeOfDay(slot.endTime)}` : "One slot";
}

function UseSwitch({ rule }: { rule: PricingRule }) {
  const [updateRule] = useUpdatePricingRuleMutation();
  return (
    <ActiveSwitch
      label={`Use ${rule.name}`}
      isActive={rule.isActive}
      onChange={(isActive) => updateRule({ id: rule.id, isActive }).unwrap()}
    />
  );
}

function RuleActions({ rule }: { rule: PricingRule }) {
  const [deleteRule] = useDeletePricingRuleMutation();
  return (
    <span className="flex gap-2">
      <FormDialog
        trigger={
          <Button variant="outline" size="sm">
            Edit
          </Button>
        }
        title={`Edit ${rule.name}`}
      >
        {(close) => <PricingRuleForm rule={rule} onDone={close} />}
      </FormDialog>
      <ConfirmDialog
        trigger={
          <Button variant="destructive" size="sm">
            Delete
          </Button>
        }
        title={`Delete ${rule.name}?`}
        description="Bookings already made keep their price."
        action="Delete special price"
        isDestructive
        onConfirm={async () => {
          await deleteRule(rule.id).unwrap();
          toast.success(`${rule.name} deleted.`);
        }}
      />
    </span>
  );
}
