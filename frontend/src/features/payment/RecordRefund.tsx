"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormDialog } from "@/components/form/FormDialog";
import { FormError, showApiError } from "@/components/form/FormError";
import { SelectField } from "@/components/form/SelectField";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { taka } from "@/lib/schemas";
import { useRefundMutation } from "./paymentApi";
import { PaymentHistory } from "./PaymentHistory";
import type { RefundDue } from "./types";

type RecordRefundProps = { booking: Pick<RefundDue, "id" | "customerName" | "balance"> };

// The money itself goes back by hand or through the SSLCommerz merchant panel. This writes it down.
export function RecordRefund({ booking }: RecordRefundProps) {
  return (
    <FormDialog
      trigger={<Button size="sm">Record refund</Button>}
      title={`Refund for ${booking.customerName}`}
      description="First give the money back in cash, or refund the payment in the SSLCommerz merchant panel. Then record it here."
    >
      {(close) => <RefundForm booking={booking} onDone={close} />}
    </FormDialog>
  );
}

function getSchema(refundable: number) {
  return z
    .object({
      method: z.enum(["Cash", "OnlinePayment"], "Choose how the money went back."),
      amount: taka.min(1, "Enter the amount you returned.").max(refundable, `At most ${formatMoney(refundable)}.`),
      transactionId: z.string().trim(),
    })
    .refine(({ method, transactionId }) => method === "Cash" || /^[A-Za-z0-9_-]{6,50}$/.test(transactionId), {
      path: ["transactionId"],
      message: "Enter the refund reference from the SSLCommerz merchant panel.",
    });
}

function RefundForm({ booking, onDone }: RecordRefundProps & { onDone: () => void }) {
  const { refundable } = booking.balance;
  const schema = getSchema(refundable);
  const [refund] = useRefundMutation();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { amount: refundable, transactionId: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const method = useWatch({ control: form.control, name: "method" });

  const submit = form.handleSubmit(async ({ transactionId, ...values }) => {
    const { amount } = values;
    try {
      await refund(
        values.method === "Cash"
          ? { bookingId: booking.id, method: "Cash", amount }
          : { bookingId: booking.id, method: "OnlinePayment", amount, transactionId },
      ).unwrap();
      toast.success(`Refund of ${formatMoney(amount)} recorded.`);
      onDone();
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <div className="rounded-lg border p-4">
        <PaymentHistory bookingId={booking.id} />
      </div>
      <SelectField
        label="How did the money go back?"
        defaultValue=""
        error={errors.method?.message}
        {...form.register("method")}
      >
        <option value="" disabled>
          Choose
        </option>
        <option value="OnlinePayment">Online, through SSLCommerz</option>
        <option value="Cash">Cash</option>
      </SelectField>
      {method === "OnlinePayment" && (
        <TextField
          label="Refund reference"
          hint="The merchant panel shows it after the refund."
          autoComplete="off"
          error={errors.transactionId?.message}
          {...form.register("transactionId")}
        />
      )}
      <TextField
        label="Amount, in taka"
        type="number"
        inputMode="numeric"
        error={errors.amount?.message}
        {...form.register("amount", { valueAsNumber: true })}
      />
      <SubmitButton isPending={isSubmitting}>Record refund</SubmitButton>
    </form>
  );
}
