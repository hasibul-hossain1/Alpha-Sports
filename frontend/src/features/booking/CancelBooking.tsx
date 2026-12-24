"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { CallTurf } from "@/components/CallTurf";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { useNow } from "@/lib/useNow";
import { useCancelBookingMutation } from "./bookingApi";
import { getKeptAmount, isInCustomerTime } from "./cancellation";
import type { BookingDetails } from "./types";

// A customer can cancel until 24 hours before the start.
export function CancelMyBooking({ booking }: { booking: BookingDetails }) {
  const now = useNow(30_000);
  if (Date.parse(booking.endAt) <= now) return null;
  if (!isInCustomerTime(booking, now)) {
    return (
      <p className="text-sm text-muted-foreground">
        This game starts in less than 24 hours, so it cannot be cancelled here. <CallTurf /> for help.
      </p>
    );
  }
  return <CancelDialog booking={booking} payer="you" kept={getKeptAmount(booking, "customer", now)} />;
}

// Staff can cancel at any time. Who asked for it decides how much money goes back.
export function CancelForCustomer({ booking }: { booking: BookingDetails }) {
  const now = useNow(30_000);
  const [askedByCustomer, setAskedByCustomer] = useState(true);
  const name = useId();
  const reasons = [
    { label: "The customer asked for it", isByCustomer: true },
    { label: "The turf cannot offer this time", isByCustomer: false },
  ];

  return (
    <CancelDialog
      booking={booking}
      payer="the customer"
      kept={getKeptAmount(booking, askedByCustomer ? "customer" : "turf", now)}
      requestedByCustomer={askedByCustomer}
    >
      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-2 font-medium">Why is it cancelled?</legend>
        {reasons.map(({ label, isByCustomer }) => (
          <label key={label} className="flex items-center gap-2.5 py-1">
            <input
              type="radio"
              name={name}
              checked={askedByCustomer === isByCustomer}
              onChange={() => setAskedByCustomer(isByCustomer)}
              className="size-4 accent-turf"
            />
            {label}
          </label>
        ))}
      </fieldset>
    </CancelDialog>
  );
}

type CancelDialogProps = {
  booking: BookingDetails;
  // Who gets the money back, as the reader would say it.
  payer: "you" | "the customer";
  kept: number;
  requestedByCustomer?: boolean;
  children?: React.ReactNode;
};

function CancelDialog({ booking, payer, kept, requestedByCustomer, children }: CancelDialogProps) {
  const [cancelBooking] = useCancelBookingMutation();
  const paid = booking.balance.paid - booking.balance.refunded;

  return (
    <ConfirmDialog
      trigger={
        <Button variant="destructive" className="w-fit">
          Cancel booking
        </Button>
      }
      title="Cancel this booking?"
      description={
        paid > 0
          ? `The turf keeps ${formatMoney(kept)} and returns ${formatMoney(paid - kept)} to ${payer}. Someone else can then book this time.`
          : "Nothing has been paid, so nothing is owed. Someone else can then book this time."
      }
      action="Cancel booking"
      isDestructive
      onConfirm={async () => {
        await cancelBooking({ id: booking.id, requestedByCustomer }).unwrap();
        toast.success("Booking cancelled.");
      }}
    >
      {children}
    </ConfirmDialog>
  );
}
