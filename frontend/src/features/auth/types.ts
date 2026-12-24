export type UserRole = "Player" | "Staff" | "Admin";
export type UserStatus = "Active" | "Suspended";

export type User = {
  id: string;
  name: string;
  email: string;
  mobileNumber: string;
  role: UserRole;
  status: UserStatus;
  avatarUrl: string | null;
  emailVerifiedAt: string | null;
};

export function isStaff(user: User): boolean {
  return user.role !== "Player";
}
