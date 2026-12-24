import type { Metadata } from "next";
import { Profile } from "@/features/auth/Profile";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return <Profile />;
}
