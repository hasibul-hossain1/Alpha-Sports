"use client";

import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { useNow } from "@/lib/useNow";
import { useCancelBookingMutation } from "./bookingApi";
import type { BookingDetails } from "./types";

const customerNoticeMs = 24 * 60 * 60 * 1000;

// A customer can cancel until 24 hours before the start. The turf then keeps half of the advance.
export function CancelBooking({ booking }: { booking: BookingDetails }) {
  const now = useNow(30_000);
  const [cancelBooking] = useCancelBookingMutation();
  const { advanceRequired, paid, refunded } = booking.balance;

  if (Date.parse(booking.endAt) <= now) return null;
  if (Date.parse(booking.startAt) - now < customerNoticeMs) {
    return (
      <p className="text-sm text-muted-foreground">
        This game starts in less than 24 hours, so it cannot be cancelled here. Call the turf for help.
      </p>
    );
  }

  const paidNow = paid - refunded;
  const kept = Math.min(paidNow, Math.floor(advanceRequired / 2));
  return (
    <ConfirmDialog
      trigger={
        <Button variant="destructive" className="w-fit">
          Cancel booking
        </Button>
      }
      title="Cancel this booking?"
      description={
        paidNow > 0
          ? `The turf keeps ${formatMoney(kept)} and returns ${formatMoney(paidNow - kept)} to you. Someone else can then book this time.`
          : "You have not paid anything, so nothing is owed. Someone else can then book this time."
      }
      action="Cancel booking"
      isDestructive
      onConfirm={async () => {
        await cancelBooking({ id: booking.id }).unwrap();
        toast.success("Booking cancelled.");
      }}
    />
  );
}
