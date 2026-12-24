import { api } from "@/store/api";

export type Slot = {
  id: string;
  name: string | null;
  // Times of day in Dhaka, as HH:MM.
  startTime: string;
  endTime: string;
  price: number;
  isActive: boolean;
};
export type ManagedSlot = Slot & { upcomingBookings: number };

type SlotFields = Pick<Slot, "name" | "startTime" | "endTime" | "price">;
type SlotPlan = Pick<Slot, "startTime" | "endTime" | "price"> & { slotMinutes: number };
export type GeneratedSlots = { slots: Slot[]; skipped: number; unusedMinutes: number };

export const slotApi = api.injectEndpoints({
  endpoints: (build) => ({
    listSlots: build.query<ManagedSlot[], void>({
      query: () => "/slots/manage",
      transformResponse: (data: { slots: ManagedSlot[] }) => data.slots,
      providesTags: ["Slot", "Booking"],
    }),
    createSlot: build.mutation<unknown, SlotFields>({
      query: (body) => ({ url: "/slots", method: "POST", body }),
      invalidatesTags: ["Slot"],
    }),
    generateSlots: build.mutation<GeneratedSlots, SlotPlan>({
      query: (body) => ({ url: "/slots/generate", method: "POST", body }),
      invalidatesTags: ["Slot"],
    }),
    updateSlot: build.mutation<unknown, { id: string } & Partial<SlotFields & { isActive: boolean }>>({
      query: ({ id, ...body }) => ({ url: `/slots/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Slot"],
    }),
  }),
});

export const { useListSlotsQuery, useCreateSlotMutation, useGenerateSlotsMutation, useUpdateSlotMutation } = slotApi;
