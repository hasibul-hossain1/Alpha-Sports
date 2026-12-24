"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { CallTurf } from "@/components/CallTurf";
import { SubmitButton } from "@/components/form/SubmitButton";
import { formatMoney } from "@/lib/money";
import { toApiError } from "@/store/api";
import type { BookingDetails } from "@/features/booking/types";
import { useGetPaymentInfoQuery, useStartPaymentMutation } from "./paymentApi";

// Lets the customer choose how much to pay now, then opens the SSLCommerz page.
export function PayOnline({ booking }: { booking: BookingDetails }) {
  const { data: info } = useGetPaymentInfoQuery();
  const [startPayment, { isLoading }] = useStartPaymentMutation();
  const { advanceRequired, paid, dueLeft } = booking.balance;
  const advanceLeft = Math.max(0, advanceRequired - paid);
  const isUnpaidHold = booking.status === "Pending";
  const choices = isUnpaidHold && advanceLeft < dueLeft ? [advanceLeft, dueLeft] : [dueLeft];
  const [chosen, setChosen] = useState<number>();
  const name = useId();
  const amount = chosen !== undefined && choices.includes(chosen) ? chosen : (choices[0] ?? 0);

  if (info && !info.acceptsOnlinePayment) {
    if (!isUnpaidHold) return <p className="text-sm">Pay in cash at the turf.</p>;
    return (
      <p className="text-sm">
        Online payment is off right now. <CallTurf /> to keep this booking.
      </p>
    );
  }

  const pay = async () => {
    try {
      const { url } = await startPayment({ bookingId: booking.id, amount }).unwrap();
      window.location.assign(url);
    } catch (error) {
      toast.error(toApiError(error).message);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {!isUnpaidHold && <p className="text-sm">Pay in cash at the turf, or pay online now.</p>}
      {choices.length > 1 && (
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-medium">How much do you want to pay now?</legend>
          {choices.map((choice) => (
            <label
              key={choice}
              className="flex cursor-pointer items-center gap-3 rounded-lg border border-input bg-card px-4 py-3 has-checked:border-turf has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name={name}
                checked={choice === amount}
                onChange={() => setChosen(choice)}
                className="size-4 accent-turf outline-none"
              />
              <span className="flex flex-col">
                <span className="font-semibold tabular-nums">{formatMoney(choice)}</span>
                <span className="text-sm text-muted-foreground">
                  {choice === dueLeft ? "Everything now" : `${formatMoney(dueLeft - choice)} at the turf`}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <SubmitButton type="button" size="lg" isPending={isLoading} onClick={pay}>
        Pay {formatMoney(amount)} online
      </SubmitButton>
      <p className="text-sm text-muted-foreground">
        You pay on the SSLCommerz page with bKash, Nagad, or a card, and then come back here.
      </p>
    </div>
  );
}
