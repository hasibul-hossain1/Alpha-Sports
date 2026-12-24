import type { User, UserRole, UserStatus } from "@/features/auth/types";
import { api } from "@/store/api";

export type ListedUser = User & { createdAt: string };
type UserPage = { users: ListedUser[]; page: number; pageSize: number; total: number };
type UserFilters = { search?: string; role?: string; status?: string; page?: number };

export const userApi = api.injectEndpoints({
  endpoints: (build) => ({
    listUsers: build.query<UserPage, UserFilters>({
      query: (params) => ({ url: "/users", params }),
      providesTags: ["User"],
    }),
    updateUser: build.mutation<unknown, { id: string; role: UserRole; status: UserStatus }>({
      query: ({ id, ...body }) => ({ url: `/users/${id}`, method: "PATCH", body }),
      invalidatesTags: ["User"],
    }),
  }),
});

export const { useListUsersQuery, useUpdateUserMutation } = userApi;
