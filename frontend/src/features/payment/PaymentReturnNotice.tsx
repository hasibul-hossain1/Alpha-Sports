import { CircleCheckIcon, InfoIcon, TriangleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { BookingDetails } from "@/features/booking/types";
import { formatMoney } from "@/lib/money";

type Notice = { title: string; text: string; isProblem?: boolean };

// What to tell a customer who has just come back from SSLCommerz. The API sends the result in the address.
function getNotice(result: string | null, booking: BookingDetails): Notice | null {
  const isWaiting = booking.status === "Pending";
  if (result === "paid" && booking.status === "Expired") {
    return {
      title: "Your payment arrived after the hold ended",
      text: `Someone else has this time now. The turf will return ${formatMoney(booking.balance.refundable)} to you.`,
      isProblem: true,
    };
  }
  if (result === "paid") return { title: "Payment received", text: "Your time is booked. See you on the field." };
  if (result === "review" && isWaiting) {
    return {
      title: "Your payment is being checked",
      text: "SSLCommerz asked the turf to look at this payment. Your time stays held until they do.",
    };
  }
  if (result === "unconfirmed" && isWaiting) {
    return {
      title: "Waiting for SSLCommerz to confirm the payment",
      text: "This page updates by itself. If money left your account, do not pay again.",
    };
  }
  if (result === "failed" && isWaiting) {
    return { title: "The payment did not go through", text: "You can try again while the time is held.", isProblem: true };
  }
  if (result === "cancelled" && isWaiting) {
    return { title: "You stopped the payment", text: "Nothing was charged. You can pay while the time is held." };
  }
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
