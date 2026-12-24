import { z } from "zod";
import { UserRole, UserStatus } from "../../../prisma/enums.js";
import { pageFields, searchField } from "../../utils/listQuery.js";

export const userParamsSchema = z.object({ userId: z.uuid() });

export const listUsersSchema = z.object({
  search: searchField,
  role: z.enum(UserRole).optional(),
  status: z.enum(UserStatus).optional(),
  page: pageFields.page,
});

export const updateUserSchema = z.strictObject({
  role: z.enum(UserRole),
  status: z.enum(UserStatus),
}).partial().refine((fields) => Object.values(fields).some((value) => value !== undefined), {
  message: "Provide a role or a status.",
});

export type ListUsersInput = z.infer<typeof listUsersSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
