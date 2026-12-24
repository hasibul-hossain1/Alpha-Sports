import { api } from "@/store/api";
import type { Availability, Booking, BookingDetails, BookingPage } from "./types";

export type BookingFilters = {
  // "my" lists the signed-in customer's bookings. "manage" lists everyone's, for staff.
  scope: "my" | "manage";
  search?: string;
  status?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
};

type NewBooking = {
  date: string;
  slotId: string;
  sportId: string;
  // Staff fill this in for a customer who phones or walks in.
  customer?: { name: string; phone: string };
};

const readBooking = (data: { booking: Booking }) => data.booking;

export const bookingApi = api.injectEndpoints({
  endpoints: (build) => ({
    getAvailability: build.query<Availability, string>({
      query: (date) => ({ url: "/bookings/availability", params: { date } }),
      providesTags: ["Booking", "Slot", "Price", "Closure", "Field"],
    }),
    listBookings: build.query<BookingPage, BookingFilters>({
      query: ({ scope, ...params }) => ({ url: `/bookings/${scope}`, params }),
      providesTags: ["Booking"],
    }),
    getBooking: build.query<BookingDetails, string>({
      query: (id) => `/bookings/${id}`,
      transformResponse: (data: { booking: BookingDetails }) => data.booking,
      providesTags: ["Booking"],
    }),
    createBooking: build.mutation<Booking, NewBooking>({
      query: (body) => ({ url: "/bookings", method: "POST", body }),
      transformResponse: readBooking,
      invalidatesTags: ["Booking"],
    }),
    confirmBooking: build.mutation<Booking, string>({
      query: (id) => ({ url: `/bookings/${id}/confirm`, method: "PATCH" }),
      transformResponse: readBooking,
      invalidatesTags: ["Booking"],
    }),
    completeBooking: build.mutation<Booking, string>({
      query: (id) => ({ url: `/bookings/${id}/complete`, method: "PATCH" }),
      transformResponse: readBooking,
      invalidatesTags: ["Booking"],
    }),
    cancelBooking: build.mutation<Booking, { id: string; requestedByCustomer?: boolean }>({
      query: ({ id, ...body }) => ({ url: `/bookings/${id}/cancel`, method: "PATCH", body }),
      transformResponse: readBooking,
      invalidatesTags: ["Booking"],
    }),
  }),
});

export const {
  useGetAvailabilityQuery,
  useListBookingsQuery,
  useGetBookingQuery,
  useCreateBookingMutation,
  useConfirmBookingMutation,
  useCompleteBookingMutation,
  useCancelBookingMutation,
} = bookingApi;
