"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormError, showApiError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import type { Booking } from "@/features/booking/types";
import { formatDateTime, toTimestamp } from "@/lib/date";
import { useCloseFieldMutation, useListAffectedBookingsQuery, type Period } from "./closureApi";

const moment = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Choose a day and a time.");

const closureSchema = z
  .object({ start: moment, end: moment, reason: z.string().trim().max(255) })
  .refine(({ start, end }) => end > start, { path: ["end"], message: "The end must be after the start." });

function getPeriod(start: string, end: string): Period | null {
  const isComplete = moment.safeParse(start).success && moment.safeParse(end).success && end > start;
  return isComplete ? { startAt: toTimestamp(start), endAt: toTimestamp(end) } : null;
}

export function CloseFieldForm({ onDone }: { onDone: () => void }) {
  const [closeField] = useCloseFieldMutation();
  const form = useForm({
    resolver: zodResolver(closureSchema),
    defaultValues: { start: "", end: "", reason: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const [start, end] = useWatch({ control: form.control, name: ["start", "end"] });
  const period = getPeriod(start, end);
  const { currentData: affected = [] } = useListAffectedBookingsQuery(period ?? { startAt: "", endAt: "" }, {
    skip: period === null,
    refetchOnMountOrArgChange: true,
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      await closeField({
        startAt: toTimestamp(values.start),
        endAt: toTimestamp(values.end),
        reason: values.reason || null,
        // The bookings are listed above the button, so pressing it accepts them.
        allowOverlap: affected.length > 0,
      }).unwrap();
      toast.success("The field is closed for this time.");
      onDone();
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <TextField label="Closed from" type="datetime-local" error={errors.start?.message} {...form.register("start")} />
      <TextField label="Open again at" type="datetime-local" error={errors.end?.message} {...form.register("end")} />
      <TextField
        label="Reason"
        hint="Optional. Only staff see it."
        error={errors.reason?.message}
        {...form.register("reason")}
      />
      {affected.length > 0 && <AffectedBookings bookings={affected} />}
      <SubmitButton isPending={isSubmitting}>
        {affected.length > 0 ? "Close the field anyway" : "Close the field"}
      </SubmitButton>
    </form>
  );
}

function AffectedBookings({ bookings }: { bookings: Booking[] }) {
  return (
    <div role="status" className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
      <p className="font-semibold">
        {bookings.length === 1 ? "1 booking falls" : `${bookings.length} bookings fall`} in this time
      </p>
      <p>Closing the field does not cancel them. Call these customers, then cancel their bookings.</p>
      <ul className="flex max-h-40 flex-col gap-1.5 overflow-y-auto">
        {bookings.map((booking) => (
          <li key={booking.id}>
            <Link
              href={`/dashboard/bookings/${booking.id}`}
              className="font-medium text-primary underline underline-offset-4"
            >
              {formatDateTime(booking.startAt)}
            </Link>{" "}
            {booking.customerName}, {booking.customerPhone}
          </li>
        ))}
      </ul>
    </div>
  );
}
