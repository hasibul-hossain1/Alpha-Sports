import { z } from "zod";
import { BookingStatus } from "../../../prisma/enums.js";
import { pageFields, searchField, sortBy } from "../../utils/listQuery.js";
import { mobileNumberSchema } from "../auth/auth.validation.js";

export const bookingParamsSchema = z.object({ bookingId: z.uuid() });

export const availabilitySchema = z.object({ date: z.iso.date() });

export const listBookingsSchema = z.object({
  status: z.enum(BookingStatus).optional(),
  // Business dates. A booking counts on the day it is played.
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  sort: sortBy(["startAt", "createdAt", "totalAmount"]).prefault("-startAt"),
  ...pageFields,
});

export const manageBookingsSchema = listBookingsSchema.extend({ search: searchField });

// Unknown fields such as a price or status are ignored. The server decides them.
export const createBookingSchema = z.object({
  date: z.iso.date(),
  slotId: z.uuid(),
  sportId: z.uuid(),
  customer: z.object({
    name: z.string().trim().min(1).max(255),
    phone: mobileNumberSchema,
  }).optional(),
});

// Staff set this when the customer asked for the cancellation. It decides the refund.
export const cancelBookingSchema = z.object({ requestedByCustomer: z.boolean().default(false) });

export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type ListBookingsInput = z.infer<typeof manageBookingsSchema>;
