export const bookingStatuses = ["Pending", "Confirmed", "Completed", "Cancelled", "Expired"] as const;
export type BookingStatus = (typeof bookingStatuses)[number];

// Worked out by the API from a booking's price and payments.
export type Balance = {
  totalAmount: number;
  advanceRequired: number;
  paid: number;
  refunded: number;
  dueLeft: number;
  refundable: number;
};

export type Booking = {
  id: string;
  slotId: string;
  sportId: string;
  // Null for a customer without an account.
  userId: string | null;
  createdById: string | null;
  customerName: string;
  customerPhone: string;
  startAt: string;
  endAt: string;
  totalAmount: number;
  cancellationFee: number | null;
  status: BookingStatus;
  // When the hold on an unpaid booking ends. Null while a payment is being checked.
  expiresAt: string | null;
  createdAt: string;
};

export type ListedBooking = Booking & { sport: { name: string } | null; balance: Balance };
export type BookingDetails = ListedBooking & {
  slot: { name: string | null } | null;
  createdBy: { name: string } | null;
};
export type BookingPage = { bookings: ListedBooking[]; page: number; pageSize: number; total: number };

export type AvailableSlot = {
  slotId: string;
  name: string | null;
  startAt: string;
  endAt: string;
  price: number;
  isAvailable: boolean;
};
export type Availability = { date: string; lastBookableDate: string; slots: AvailableSlot[] };
