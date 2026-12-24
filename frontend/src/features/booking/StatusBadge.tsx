import { Badge } from "@/components/ui/badge";
import type { PaymentStatus } from "@/features/payment/types";
import { cn } from "@/lib/utils";
import type { BookingStatus } from "./types";

const waiting = "bg-[#f6ead0] text-[#7a4f00]";
const good = "bg-[#dcebd0] text-[#2f5419]";
const bad = "bg-[#f7e2de] text-[#a32626]";
const quiet = "bg-secondary text-muted-foreground";

const styles: Record<BookingStatus | PaymentStatus, string> = {
  Pending: waiting,
  Confirmed: good,
  Completed: "bg-[#dcebf3] text-[#1a5c83]",
  Cancelled: bad,
  Expired: quiet,
  Paid: good,
  Failed: bad,
};

export function StatusBadge({ status }: { status: BookingStatus | PaymentStatus }) {
  return <Badge className={cn("rounded-sm", styles[status])}>{status}</Badge>;
}
