"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormDialog } from "@/components/form/FormDialog";
import { FormError, showApiError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { Button } from "@/components/ui/button";
import type { BookingDetails } from "@/features/booking/types";
import { formatMoney } from "@/lib/money";
import { taka } from "@/lib/schemas";
import { useRecordCashMutation } from "./paymentApi";

export function RecordCash({ booking }: { booking: BookingDetails }) {
  const { advanceRequired, paid, dueLeft } = booking.balance;
  const advanceLeft = Math.max(0, advanceRequired - paid);
  const isHeld = booking.status === "Pending";

  return (
    <FormDialog
      trigger={<Button>Record cash</Button>}
      title="Record cash"
      description={
        isHeld
          ? `The booking is confirmed once the customer has paid ${formatMoney(advanceLeft)}.`
          : `${formatMoney(dueLeft)} is left to pay.`
      }
    >
      {(close) => <CashForm booking={booking} suggested={isHeld ? advanceLeft : dueLeft} onDone={close} />}
    </FormDialog>
  );
}

type CashFormProps = { booking: BookingDetails; suggested: number; onDone: () => void };

function CashForm({ booking, suggested, onDone }: CashFormProps) {
  const { dueLeft } = booking.balance;
  const [recordCash] = useRecordCashMutation();
  const form = useForm({
    resolver: zodResolver(
      z.object({
        amount: taka.min(1, "Enter the cash you received.").max(dueLeft, `Only ${formatMoney(dueLeft)} is left to pay.`),
      }),
    ),
    defaultValues: { amount: suggested },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async ({ amount }) => {
    try {
      await recordCash({ bookingId: booking.id, amount }).unwrap();
      toast.success(`${formatMoney(amount)} in cash recorded.`);
      onDone();
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <TextField
        label="Cash received, in taka"
        type="number"
        inputMode="numeric"
        error={errors.amount?.message}
        {...form.register("amount", { valueAsNumber: true })}
      />
      <SubmitButton isPending={isSubmitting}>Record cash</SubmitButton>
    </form>
  );
}
