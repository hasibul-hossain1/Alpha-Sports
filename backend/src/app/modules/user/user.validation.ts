import { z } from "zod";
import { UserRole, UserStatus } from "../../../prisma/enums.js";

export const userParamsSchema = z.object({ userId: z.uuid() });

export const listUsersSchema = z.object({
  search: z.string().trim().max(255).optional(),
  role: z.enum(UserRole).optional(),
  status: z.enum(UserStatus).optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
});

export const updateUserSchema = z.strictObject({
  role: z.enum(UserRole),
  status: z.enum(UserStatus),
}).partial().refine((fields) => Object.values(fields).some((value) => value !== undefined), {
  message: "Provide a role or a status.",
});

export type ListUsersInput = z.infer<typeof listUsersSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
