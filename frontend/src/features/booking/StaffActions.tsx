"use client";

import Link from "next/link";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Panel } from "@/components/Panel";
import { Button } from "@/components/ui/button";
import { useUser } from "@/features/auth/UserContext";
import { RecordCash } from "@/features/payment/RecordCash";
import { RecordRefund } from "@/features/payment/RecordRefund";
import { formatMoney } from "@/lib/money";
import { useNow } from "@/lib/useNow";
import { useCompleteBookingMutation, useConfirmBookingMutation } from "./bookingApi";
import { CancelForCustomer } from "./CancelBooking";
import type { BookingDetails } from "./types";

// What staff can do with a booking in its current state.
export function StaffActions({ booking }: { booking: BookingDetails }) {
  const user = useUser();
  const now = useNow(30_000);
  const [confirmBooking] = useConfirmBookingMutation();
  const [completeBooking] = useCompleteBookingMutation();
  const { status, balance } = booking;
  const isOpen = status === "Pending" || status === "Confirmed";
  const isBeingChecked = status === "Pending" && booking.expiresAt === null;
  const isRefundDue = balance.refundable > 0;
  if (!isOpen && balance.dueLeft === 0 && !isRefundDue) return null;

  const title = isRefundDue
    ? `${formatMoney(balance.refundable)} to return`
    : balance.dueLeft > 0
      ? `${formatMoney(balance.dueLeft)} to collect`
      : "Fully paid";

  return (
    <Panel title={title}>
      {isRefundDue && user.role !== "Admin" && (
        <p className="text-sm">An admin returns the money to the customer.</p>
      )}
      {isBeingChecked && (
        <p className="text-sm">
          An online payment for this booking needs a check first.{" "}
          <Link href="/dashboard/payments/pending" className="font-medium text-primary underline underline-offset-4">
            Open payments to check
          </Link>
        </p>
      )}
      <div className="flex flex-wrap gap-2 empty:hidden">
        {isRefundDue && user.role === "Admin" && <RecordRefund booking={booking} />}
        {balance.dueLeft > 0 && <RecordCash booking={booking} />}
        {status === "Pending" && (
          <ConfirmDialog
            trigger={<Button variant="outline">Confirm booking</Button>}
            title="Confirm without the advance?"
            description="The time stays booked even though the advance has not been paid. Do this only for customers you trust."
            action="Confirm booking"
            onConfirm={async () => {
              await confirmBooking(booking.id).unwrap();
              toast.success("Booking confirmed.");
            }}
          />
        )}
        {status === "Confirmed" && Date.parse(booking.endAt) <= now && (
          <ConfirmDialog
            trigger={<Button variant="outline">Complete booking</Button>}
            title="Did the game take place?"
            description={
              balance.dueLeft > 0
                ? `${formatMoney(balance.dueLeft)} is still to be collected. You can record it later too.`
                : "Everything is paid."
            }
            action="Complete booking"
            onConfirm={async () => {
              await completeBooking(booking.id).unwrap();
              toast.success("Booking completed.");
            }}
          />
        )}
        {isOpen && <CancelForCustomer booking={booking} />}
      </div>
    </Panel>
  );
}
