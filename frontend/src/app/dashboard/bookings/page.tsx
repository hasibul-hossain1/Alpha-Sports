import type { Metadata } from "next";
import { BookingList } from "@/features/booking/BookingList";

export const metadata: Metadata = { title: "Bookings" };

export default function BookingsPage() {
  return <BookingList />;
}
