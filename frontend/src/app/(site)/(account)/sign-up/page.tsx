import type { Metadata } from "next";
import { AccountPage } from "@/features/auth/AccountPage";
import { GoogleSignIn } from "@/features/auth/GoogleSignIn";
import { SignUpForm } from "@/features/auth/SignUpForm";
import { SwitchAccountPage } from "@/features/auth/SwitchAccountPage";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage() {
  return (
    <AccountPage
      title="Create an account"
      description={
        <>
          Already have one? <SwitchAccountPage to="/sign-in">Sign in</SwitchAccountPage>
        </>
      }
    >
      <GoogleSignIn />
      <SignUpForm />
    </AccountPage>
  );
}
