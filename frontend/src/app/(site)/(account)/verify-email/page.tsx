import type { Metadata } from "next";
import { AccountPage } from "@/features/auth/AccountPage";
import { VerifyEmail } from "@/features/auth/VerifyEmail";

export const metadata: Metadata = { title: "Verify your email", referrer: "no-referrer" };

export default function VerifyEmailPage() {
  return (
    <AccountPage title="Verify your email" description="This confirms that the address on your account is yours.">
      <VerifyEmail />
    </AccountPage>
  );
}
