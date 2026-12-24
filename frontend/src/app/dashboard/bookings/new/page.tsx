import type { Metadata } from "next";
import { NewBooking } from "@/features/booking/NewBooking";

export const metadata: Metadata = { title: "New booking" };

export default function NewBookingPage() {
  return <NewBooking />;
}
