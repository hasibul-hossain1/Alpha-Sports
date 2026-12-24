import type { Metadata } from "next";
import { AccountPage } from "@/features/auth/AccountPage";
import { ForgotPasswordForm } from "@/features/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AccountPage title="Reset your password" description="Enter your email to get a link for choosing a new password.">
      <ForgotPasswordForm />
    </AccountPage>
  );
}
