import { and, or } from "@prisma/orm-postgres/orm-client";
import { StatusCodes } from "http-status-codes";
import type { Models } from "../../../prisma/contract.d.js";
import { db } from "../../../prisma/db.js";
import { UserRole, UserStatus } from "../../../prisma/enums.js";
import { AppError } from "../../errors/AppError.js";
import { getLikePattern } from "../../utils/listQuery.js";
import type { ListUsersInput, UpdateUserInput } from "./user.validation.js";

const pageSize = 20;

const userFields = [
  "id",
  "name",
  "email",
  "mobileNumber",
  "role",
  "status",
  "avatarUrl",
  "emailVerifiedAt",
  "createdAt",
] as const;
type User = Pick<Models.public_User, (typeof userFields)[number]>;
type UserPage = { users: User[]; page: number; pageSize: number; total: number };

export async function listUsers({ search, role, status, page }: ListUsersInput): Promise<UserPage> {
  let users = db.orm.public.User.where({ deletedAt: null });
  if (role) users = users.where({ role });
  if (status) users = users.where({ status });
  if (search) {
    const pattern = getLikePattern(search);
    users = users.where((user) => or(
      user.name.ilike(pattern),
      user.email.ilike(pattern),
      user.mobileNumber.ilike(pattern),
    ));
  }

  const [rows, { total }] = await Promise.all([
    users
      .select(...userFields)
      .orderBy([(user) => user.createdAt.desc(), (user) => user.id.asc()])
      .limit(pageSize)
      .offset((page - 1) * pageSize)
      .all(),
    users.aggregate((aggregate) => ({ total: aggregate.count() })),
  ]);
  return { users: rows, page, pageSize, total };
}

export async function updateUser(id: string, input: UpdateUserInput, adminId: string): Promise<User> {
  if (id === adminId) {
    throw new AppError(StatusCodes.CONFLICT, "CANNOT_CHANGE_SELF", "Ask another admin to change your role or status.");
  }

  return db.transaction(async (tx) => {
    // Locking the admins stops two of them from removing each other and leaving none.
    const admins = await tx.orm.public.User
      .where((user) => and(
        user.role.eq(UserRole.Admin),
        user.status.eq(UserStatus.Active),
        user.deletedAt.isNull(),
      ))
      .select("id")
      .orderBy((user) => user.id.asc())
      .forNoKeyUpdate()
      .all();
    if (!admins.some((admin) => admin.id === adminId)) {
      throw new AppError(StatusCodes.FORBIDDEN, "FORBIDDEN", "Your role cannot perform this action.");
    }

    const user = await tx.orm.public.User
      .where({ id, deletedAt: null })
      .select(...userFields)
      .updateFirst({
        ...(input.role === undefined ? {} : { role: input.role }),
        ...(input.status === undefined ? {} : { status: input.status }),
      });
    if (!user) {
      throw new AppError(StatusCodes.NOT_FOUND, "USER_NOT_FOUND", "User not found.");
    }
    return user;
  });
}
