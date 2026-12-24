import { CircleCheckIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { BookingDetails } from "@/features/booking/types";
import { formatMoney } from "@/lib/money";

type Notice = { title: string; text: string; isProblem?: boolean };

// What to tell a customer who has just come back from SSLCommerz. The API sends the result in the address, which stays
// there when the booking changes, so the booking decides whether the result still means something.
function getNotice(result: string | null, { status, balance }: BookingDetails): Notice | null {
  const isReserved = status === "Confirmed" || status === "Completed";
  if (result === "paid" && isReserved) {
    return {
      title: "Payment received",
      text: status === "Confirmed" ? "Your time is booked. See you on the field." : "Thank you for playing.",
    };
  }
  if (result === "paid" && status === "Expired" && balance.refundable > 0) {
    return {
      title: "Your payment arrived after the hold ended",
      text: `Someone else has this time now. The turf will return ${formatMoney(balance.refundable)} to you.`,
      isProblem: true,
    };
  }

  const canStillPay = status === "Pending" || (isReserved && balance.dueLeft > 0);
  if (!canStillPay) return null;
  const options = isReserved ? "You can try again, or pay in cash at the turf." : "You can pay while the time is held.";
  if (result === "unconfirmed") {
    return {
      title: "Waiting for SSLCommerz to confirm the payment",
      text: "This page updates by itself. If money left your account, do not pay again.",
    };
  }
  if (result === "failed") return { title: "The payment did not go through", text: options, isProblem: true };
  if (result === "cancelled") return { title: "You stopped the payment", text: `Nothing was charged. ${options}` };
  return null;
}

export function PaymentReturnNotice({ result, booking }: { result: string | null; booking: BookingDetails }) {
  const notice = getNotice(result, booking);
  if (!notice) return null;
  return (
    <Alert variant={notice.isProblem ? "destructive" : "default"} role="status" className="px-4 py-3">
      {notice.isProblem ? <TriangleAlertIcon /> : result === "paid" ? <CircleCheckIcon /> : <InfoIcon />}
      <AlertTitle>{notice.title}</AlertTitle>
      <AlertDescription>{notice.text}</AlertDescription>
    </Alert>
  );
}
