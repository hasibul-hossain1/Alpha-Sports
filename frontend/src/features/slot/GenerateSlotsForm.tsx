"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormError, showApiError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { taka, timeOfDay } from "@/lib/schemas";
import { useGenerateSlotsMutation, type GeneratedSlots } from "./slotApi";

const planSchema = z.object({
  startTime: timeOfDay,
  endTime: timeOfDay,
  slotMinutes: z.number("Enter the length in minutes.").int().min(15, "Use at least 15 minutes.").max(1440),
  price: taka,
});

function describe({ slots, skipped, unusedMinutes }: GeneratedSlots): string {
  const parts = [slots.length === 1 ? "1 slot added." : `${slots.length} slots added.`];
  if (skipped > 0) parts.push(`${skipped} already existed.`);
  if (unusedMinutes > 0) parts.push(`${unusedMinutes} minutes at the end are left over.`);
  return parts.join(" ");
}

// Fills a part of the day with slots of the same length and price.
export function GenerateSlotsForm({ onDone }: { onDone: () => void }) {
  const [generateSlots] = useGenerateSlotsMutation();
  const form = useForm<z.infer<typeof planSchema>>({
    resolver: zodResolver(planSchema),
    defaultValues: { startTime: "", endTime: "", slotMinutes: 90 },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      toast.success(describe(await generateSlots(values).unwrap()));
      onDone();
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="From" type="time" error={errors.startTime?.message} {...form.register("startTime")} />
        <TextField label="To" type="time" error={errors.endTime?.message} {...form.register("endTime")} />
        <TextField
          label="Minutes per slot"
          type="number"
          inputMode="numeric"
          error={errors.slotMinutes?.message}
          {...form.register("slotMinutes", { valueAsNumber: true })}
        />
        <TextField
          label="Price, in taka"
          type="number"
          inputMode="numeric"
          error={errors.price?.message}
          {...form.register("price", { valueAsNumber: true })}
        />
      </div>
      <SubmitButton isPending={isSubmitting}>Generate slots</SubmitButton>
    </form>
  );
}
