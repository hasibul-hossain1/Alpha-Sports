import type { Metadata } from "next";
import { AccountPage } from "@/features/auth/AccountPage";
import { GoogleSignIn } from "@/features/auth/GoogleSignIn";
import { SignInForm } from "@/features/auth/SignInForm";
import { SwitchAccountPage } from "@/features/auth/SwitchAccountPage";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <AccountPage
      title="Sign in"
      description={
        <>
          New here? <SwitchAccountPage to="/sign-up">Create an account</SwitchAccountPage>
        </>
      }
    >
      <GoogleSignIn />
      <SignInForm />
    </AccountPage>
  );
}
