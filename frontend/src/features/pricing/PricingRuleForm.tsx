"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ListState } from "@/components/data/ListState";
import { FormError, showApiError } from "@/components/form/FormError";
import { SelectField } from "@/components/form/SelectField";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { useListSlotsQuery, type ManagedSlot } from "@/features/slot/slotApi";
import { formatTimeOfDay } from "@/lib/date";
import { taka } from "@/lib/schemas";
import { useCreatePricingRuleMutation, useUpdatePricingRuleMutation, type PricingRule } from "./pricingApi";
import { weekdays } from "./schedule";

const ruleSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a name, like Friday price.").max(255),
    price: taka,
    // Empty means every slot.
    slotId: z.string(),
    // Checkboxes give their values as text.
    days: z.array(z.string()),
    startDate: z.string(),
    endDate: z.string(),
  })
  .refine(({ startDate, endDate }) => !startDate || !endDate || startDate <= endDate, {
    path: ["endDate"],
    message: "The last day must be on or after the first day.",
  });

type PricingRuleFormProps = { rule?: PricingRule; onDone: () => void };

// Adds a special price, or changes the given one. The slots load first, so that the saved one can be shown.
export function PricingRuleForm(props: PricingRuleFormProps) {
  const query = useListSlotsQuery();
  return (
    <ListState query={query} empty={{ title: "No slots yet", description: "Add slots before special prices." }}>
      {(slots) => <RuleForm slots={slots} {...props} />}
    </ListState>
  );
}

function RuleForm({ slots, rule, onDone }: PricingRuleFormProps & { slots: ManagedSlot[] }) {
  const [createRule] = useCreatePricingRuleMutation();
  const [updateRule] = useUpdatePricingRuleMutation();
  const form = useForm<z.infer<typeof ruleSchema>>({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      name: rule?.name ?? "",
      price: rule?.price,
      slotId: rule?.slotId ?? "",
      days: rule?.daysOfWeek.map(String) ?? [],
      startDate: rule?.startDate ?? "",
      endDate: rule?.endDate ?? "",
    },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ name, price, slotId, days, startDate, endDate }) => {
    const fields = {
      name,
      price,
      slotId: slotId || null,
      daysOfWeek: days.map(Number),
      startDate: startDate || null,
      endDate: endDate || null,
    };
    try {
      await (rule ? updateRule({ id: rule.id, ...fields }) : createRule(fields)).unwrap();
      toast.success(rule ? "Special price saved." : "Special price added.");
      onDone();
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <TextField label="Name" error={errors.name?.message} {...form.register("name")} />
      <TextField
        label="Price, in taka"
        type="number"
        inputMode="numeric"
        error={errors.price?.message}
        {...form.register("price", { valueAsNumber: true })}
      />
      <SelectField label="Slot" {...form.register("slotId")}>
        <option value="">Every slot</option>
        {slots.map((slot) => (
          <option key={slot.id} value={slot.id}>
            {formatTimeOfDay(slot.startTime)} to {formatTimeOfDay(slot.endTime)}
          </option>
        ))}
      </SelectField>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Days</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {weekdays.map((day, index) => (
            <label
              key={day}
              className="grid h-10 place-items-center rounded-lg border border-input bg-card text-sm font-medium has-checked:border-turf has-checked:bg-turf has-checked:text-chalk has-focus-visible:ring-3 has-focus-visible:ring-ring/50 md:h-9"
            >
              <input type="checkbox" value={index} className="sr-only" {...form.register("days")} />
              {day}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Choose none for every day.</p>
      </fieldset>
      <div className="grid grid-cols-2 gap-4">
        <TextField label="First day" type="date" hint="Optional" {...form.register("startDate")} />
        <TextField
          label="Last day"
          type="date"
          hint="Optional"
          error={errors.endDate?.message}
          {...form.register("endDate")}
        />
      </div>
      <SubmitButton isPending={isSubmitting}>{rule ? "Save special price" : "Add special price"}</SubmitButton>
    </form>
  );
}
