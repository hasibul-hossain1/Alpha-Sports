import type { Metadata } from "next";
import { UserList } from "@/features/user/UserList";

export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return <UserList />;
}
