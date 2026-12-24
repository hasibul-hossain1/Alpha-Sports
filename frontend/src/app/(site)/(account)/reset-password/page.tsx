import type { Metadata } from "next";
import { AccountPage } from "@/features/auth/AccountPage";
import { ResetPasswordForm } from "@/features/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default function ResetPasswordPage() {
  return (
    <AccountPage title="Choose a new password" description="Saving it signs you out on every device.">
      <ResetPasswordForm />
    </AccountPage>
  );
}
