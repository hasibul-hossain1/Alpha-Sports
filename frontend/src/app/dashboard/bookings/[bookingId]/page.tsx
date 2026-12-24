import type { Metadata } from "next";
import { BookingView } from "@/features/booking/BookingView";

export const metadata: Metadata = { title: "Booking" };

export default function BookingDetailsPage() {
  return <BookingView />;
}
