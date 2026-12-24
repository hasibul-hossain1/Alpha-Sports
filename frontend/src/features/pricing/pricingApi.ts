import { api } from "@/store/api";

export type PricingRule = {
  id: string;
  name: string;
  // Null means every slot.
  slotId: string | null;
  startDate: string | null;
  endDate: string | null;
  // 0 is Sunday. An empty list means every day.
  daysOfWeek: number[];
  price: number;
  isActive: boolean;
};
type RuleFields = Omit<PricingRule, "id" | "isActive">;

export type SlotPrice = {
  slotId: string;
  name: string | null;
  startTime: string;
  endTime: string;
  basePrice: number;
  price: number;
  pricingRule: { id: string; name: string } | null;
};

export const pricingApi = api.injectEndpoints({
  endpoints: (build) => ({
    listPricingRules: build.query<PricingRule[], void>({
      query: () => "/pricing-rules",
      transformResponse: (data: { pricingRules: PricingRule[] }) => data.pricingRules,
      providesTags: ["Price"],
    }),
    previewPrices: build.query<SlotPrice[], string>({
      query: (date) => ({ url: "/pricing-rules/preview", params: { date } }),
      transformResponse: (data: { slots: SlotPrice[] }) => data.slots,
      providesTags: ["Price", "Slot"],
    }),
    createPricingRule: build.mutation<unknown, RuleFields>({
      query: (body) => ({ url: "/pricing-rules", method: "POST", body }),
      invalidatesTags: ["Price"],
    }),
    updatePricingRule: build.mutation<unknown, { id: string } & Partial<Omit<PricingRule, "id">>>({
      query: ({ id, ...body }) => ({ url: `/pricing-rules/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Price"],
    }),
    deletePricingRule: build.mutation<null, string>({
      query: (id) => ({ url: `/pricing-rules/${id}`, method: "DELETE" }),
      invalidatesTags: ["Price"],
    }),
  }),
});

export const {
  useListPricingRulesQuery,
  usePreviewPricesQuery,
  useCreatePricingRuleMutation,
  useUpdatePricingRuleMutation,
  useDeletePricingRuleMutation,
} = pricingApi;
