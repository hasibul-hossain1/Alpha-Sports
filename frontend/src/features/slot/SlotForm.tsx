"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlertIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormError, showApiError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { taka, timeOfDay } from "@/lib/schemas";
import { useCreateSlotMutation, useUpdateSlotMutation, type ManagedSlot } from "./slotApi";

const slotSchema = z
  .object({ name: z.string().trim().max(255), startTime: timeOfDay, endTime: timeOfDay, price: taka })
  .refine(({ startTime, endTime }) => startTime !== endTime, {
    path: ["endTime"],
    message: "Choose a different end.",
  });

// Adds a slot, or changes the given one.
export function SlotForm({ slot, onDone }: { slot?: ManagedSlot; onDone: () => void }) {
  const [createSlot] = useCreateSlotMutation();
  const [updateSlot] = useUpdateSlotMutation();
  const form = useForm<z.infer<typeof slotSchema>>({
    resolver: zodResolver(slotSchema),
    defaultValues: {
      name: slot?.name ?? "",
      startTime: slot?.startTime ?? "",
      endTime: slot?.endTime ?? "",
      price: slot?.price,
    },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ name, ...fields }) => {
    const values = { ...fields, name: name || null };
    try {
      await (slot ? updateSlot({ id: slot.id, ...values }) : createSlot(values)).unwrap();
      toast.success(slot ? "Slot saved." : "Slot added.");
      onDone();
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      {slot && slot.upcomingBookings > 0 && (
        <Alert role="note">
          <TriangleAlertIcon />
          <AlertTitle>
            {slot.upcomingBookings === 1 ? "1 booking" : `${slot.upcomingBookings} bookings`} already made
          </AlertTitle>
          <AlertDescription>They keep their old time and price. Only new bookings use what you save here.</AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Starts" type="time" error={errors.startTime?.message} {...form.register("startTime")} />
        <TextField label="Ends" type="time" error={errors.endTime?.message} {...form.register("endTime")} />
      </div>
      <TextField
        label="Price, in taka"
        type="number"
        inputMode="numeric"
        error={errors.price?.message}
        {...form.register("price", { valueAsNumber: true })}
      />
      <TextField
        label="Name"
        hint="Optional. Customers see it next to the time."
        error={errors.name?.message}
        {...form.register("name")}
      />
      <SubmitButton isPending={isSubmitting}>{slot ? "Save slot" : "Add slot"}</SubmitButton>
    </form>
  );
}
