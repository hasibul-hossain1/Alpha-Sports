import { api } from "@/store/api";
import type { BookingPayments, PaymentInfo, PaymentPage, PaymentResult, PendingPayment, RefundDue } from "./types";

export type PaymentFilters = {
  search?: string;
  status?: string;
  type?: string;
  method?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: number;
};

type Refund = { bookingId: string; amount?: number } & (
  | { method: "Cash" }
  | { method: "OnlinePayment"; transactionId: string }
);

export const paymentApi = api.injectEndpoints({
  endpoints: (build) => ({
    getPaymentInfo: build.query<PaymentInfo, void>({ query: () => "/payments/info" }),
    getBookingPayments: build.query<BookingPayments, string>({
      query: (bookingId) => `/payments/booking/${bookingId}`,
      providesTags: ["Booking"],
    }),
    // Returns the SSLCommerz page where the customer pays.
    startPayment: build.mutation<{ url: string }, { bookingId: string; amount: number }>({
      query: (body) => ({ url: "/payments/gateway/start", method: "POST", body }),
      invalidatesTags: ["Booking"],
    }),
    recordCash: build.mutation<PaymentResult, { bookingId: string; amount: number }>({
      query: (body) => ({ url: "/payments/record", method: "POST", body }),
      invalidatesTags: ["Booking"],
    }),
    listPendingPayments: build.query<PendingPayment[], void>({
      query: () => "/payments/pending",
      transformResponse: (data: { payments: PendingPayment[] }) => data.payments,
      providesTags: ["Booking"],
    }),
    reviewPayment: build.mutation<PaymentResult, { id: string; decision: "verify" | "reject" }>({
      query: ({ id, decision }) => ({ url: `/payments/${id}/${decision}`, method: "PATCH" }),
      invalidatesTags: ["Booking"],
    }),
    listPayments: build.query<PaymentPage, PaymentFilters>({
      query: (params) => ({ url: "/payments", params }),
      providesTags: ["Booking"],
    }),
    listRefundsDue: build.query<RefundDue[], void>({
      query: () => "/payments/refunds-due",
      transformResponse: (data: { bookings: RefundDue[] }) => data.bookings,
      providesTags: ["Booking"],
    }),
    refund: build.mutation<PaymentResult, Refund>({
      query: (body) => ({ url: "/payments/refund", method: "POST", body }),
      invalidatesTags: ["Booking"],
    }),
  }),
});

export const {
  useGetPaymentInfoQuery,
  useGetBookingPaymentsQuery,
  useStartPaymentMutation,
  useRecordCashMutation,
  useListPendingPaymentsQuery,
  useReviewPaymentMutation,
  useListPaymentsQuery,
  useListRefundsDueQuery,
  useRefundMutation,
} = paymentApi;
