import { api } from "@/store/api";

export type Sport = { id: string; name: string; iconUrl: string | null; sortOrder: number; isActive: boolean };
type SportFields = Pick<Sport, "name" | "sortOrder">;

export const sportApi = api.injectEndpoints({
  endpoints: (build) => ({
    // Customers see active sports only. Staff manage all of them.
    listSports: build.query<Sport[], "active" | "all">({
      query: (which) => (which === "all" ? "/sports/manage" : "/sports"),
      transformResponse: (data: { sports: Sport[] }) => data.sports,
      providesTags: ["Sport"],
    }),
    createSport: build.mutation<unknown, SportFields>({
      query: (body) => ({ url: "/sports", method: "POST", body }),
      invalidatesTags: ["Sport"],
    }),
    updateSport: build.mutation<unknown, { id: string } & Partial<SportFields & { isActive: boolean }>>({
      query: ({ id, ...body }) => ({ url: `/sports/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Sport"],
    }),
    deleteSport: build.mutation<null, string>({
      query: (id) => ({ url: `/sports/${id}`, method: "DELETE" }),
      invalidatesTags: ["Sport"],
    }),
  }),
});

export const { useListSportsQuery, useCreateSportMutation, useUpdateSportMutation, useDeleteSportMutation } = sportApi;
