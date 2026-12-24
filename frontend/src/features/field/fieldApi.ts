import { api } from "@/store/api";

export type Field = { name: string; size: string | null; openTime: string; closeTime: string };

export const fieldApi = api.injectEndpoints({
  endpoints: (build) => ({
    getField: build.query<Field, void>({
      query: () => "/field",
      transformResponse: (data: { field: Field }) => data.field,
      providesTags: ["Field"],
    }),
  }),
});

export const { useGetFieldQuery } = fieldApi;
