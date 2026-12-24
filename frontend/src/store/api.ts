import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs } from "@reduxjs/toolkit/query/react";

export type ApiError = {
  status: number;
  code: string;
  message: string;
  details: { field: string; message: string }[];
};

type Envelope = {
  message?: string;
  data?: unknown;
  error?: { code: string; details?: ApiError["details"] };
};

const request = fetchBaseQuery({ baseUrl: "/api/v1" });

// Every API answer wraps its data the same way. This unwraps it, so components see plain data or an ApiError.
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, ApiError> = async (args, store, options) => {
  const { data, error } = await request(args, store, options);
  if (!error) return { data: (data as Envelope).data ?? null };

  if (typeof error.status !== "number") {
    return {
      error: { status: 0, code: "OFFLINE", message: "Check your internet connection and try again.", details: [] },
    };
  }
  const body = error.data as Envelope;
  // The session ended, so ask again who is signed in. The dashboard then opens the sign-in page.
  if (body.error?.code === "AUTHENTICATION_REQUIRED") {
    store.dispatch(api.util.invalidateTags(["Me"]));
  }
  return {
    error: {
      status: error.status,
      code: body.error?.code ?? "UNKNOWN",
      message: body.message ?? "Something went wrong. Try again.",
      details: body.error?.details ?? [],
    },
  };
};

// Features add their endpoints with injectEndpoints. The "Booking" tag also covers everything that is worked out
// from bookings: free times, payments, refunds, and reports.
export const api = createApi({
  baseQuery,
  tagTypes: ["Me", "Field", "Sport", "Slot", "Price", "Closure", "Booking", "User"],
  endpoints: () => ({}),
});

export function toApiError(error: unknown): ApiError {
  if (typeof error === "object" && error !== null && "code" in error && "details" in error) {
    return error as ApiError;
  }
  return { status: 0, code: "UNKNOWN", message: "Something went wrong. Try again.", details: [] };
}
