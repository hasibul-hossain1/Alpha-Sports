import type { BookingStatus } from "@/features/booking/types";
import { api } from "@/store/api";

type Money = { received: number; refunded: number; net: number };
export type ReportDay = { date: string; bookings: number } & Money;

export type Report = {
  from: string;
  to: string;
  // The value and the dues count confirmed and completed bookings only.
  bookings: { total: number; byStatus: Record<BookingStatus, number>; value: number; dueLeft: number };
  money: Money & { byChannel: ({ channel: string } & Money)[] };
  sports: { name: string; bookings: number; value: number }[];
  days: ReportDay[];
};

export const reportApi = api.injectEndpoints({
  endpoints: (build) => ({
    getReport: build.query<Report, { from: string; to: string }>({
      query: (params) => ({ url: "/reports", params }),
      transformResponse: (data: { report: Report }) => data.report,
      providesTags: ["Booking"],
    }),
  }),
});

export const { useGetReportQuery } = reportApi;
