import type { Booking } from "@/features/booking/types";
import { api } from "@/store/api";

// A time when the field cannot be booked, for example because of rain or repairs.
export type Closure = { id: string; startAt: string; endAt: string; reason: string | null; createdAt: string };
export type Period = { startAt: string; endAt: string };

export const closureApi = api.injectEndpoints({
  endpoints: (build) => ({
    listClosures: build.query<Closure[], void>({
      query: () => "/blocked-slots",
      transformResponse: (data: { blockedSlots: Closure[] }) => data.blockedSlots,
      providesTags: ["Closure"],
    }),
    listAffectedBookings: build.query<Booking[], Period>({
      query: (params) => ({ url: "/blocked-slots/overlaps", params }),
      transformResponse: (data: { bookings: Booking[] }) => data.bookings,
      providesTags: ["Booking"],
    }),
    closeField: build.mutation<unknown, Period & { reason: string | null; allowOverlap: boolean }>({
      query: (body) => ({ url: "/blocked-slots", method: "POST", body }),
      invalidatesTags: ["Closure"],
    }),
    reopenField: build.mutation<null, string>({
      query: (id) => ({ url: `/blocked-slots/${id}`, method: "DELETE" }),
      invalidatesTags: ["Closure"],
    }),
  }),
});

export const {
  useListClosuresQuery,
  useListAffectedBookingsQuery,
  useCloseFieldMutation,
  useReopenFieldMutation,
} = closureApi;
