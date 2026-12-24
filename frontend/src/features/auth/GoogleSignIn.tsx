"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { FormError, showApiError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { FieldSeparator } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { toApiError } from "@/store/api";
import { useSignInWithGoogleMutation } from "./authApi";
import { GoogleButton, isGoogleAvailable } from "./GoogleButton";
import { mobileNumberSchema } from "./schemas";
import { useSignedIn } from "./useSignedIn";

const linkFirst =
  "This email already has an account. Sign in with your password, then connect Google on your Profile page.";

// A new Google user has no mobile number yet, so the API asks for one before it creates the account.
export function GoogleSignIn() {
  const [signIn, { isLoading }] = useSignInWithGoogleMutation();
  const [credential, setCredential] = useState<string | null>(null);
  const [problem, setProblem] = useState<string>();
  const { onSignedIn, isLeaving } = useSignedIn();
  const form = useForm({ resolver: zodResolver(mobileNumberSchema), defaultValues: { mobileNumber: "" } });
  const { errors, isSubmitting } = form.formState;

  if (!isGoogleAvailable) return null;

  const receive = async (newCredential: string) => {
    setProblem(undefined);
    try {
      onSignedIn(await signIn({ credential: newCredential }).unwrap());
    } catch (error) {
      const { code, message } = toApiError(error);
      if (code === "MOBILE_NUMBER_REQUIRED") setCredential(newCredential);
      else if (code === "GOOGLE_LINK_REQUIRED") setProblem(linkFirst);
      else setProblem(message);
    }
  };

  const createAccount = form.handleSubmit(async ({ mobileNumber }) => {
    try {
      onSignedIn(await signIn({ credential: credential ?? "", mobileNumber }).unwrap());
    } catch (error) {
      if (toApiError(error).code === "CONFLICT") {
        form.setError("mobileNumber", { message: "Another account already uses this number." });
      } else {
        showApiError(form, error);
      }
    }
  });

  return (
    <div className="flex flex-col gap-5">
      {credential ? (
        <form onSubmit={createAccount} noValidate className="flex flex-col gap-4 rounded-lg border bg-card p-4">
          <p className="text-sm">One more thing. Add your mobile number to create the account.</p>
          <FormError message={errors.root?.message} />
          <TextField
            label="Mobile number"
            type="tel"
            autoComplete="tel"
            error={errors.mobileNumber?.message}
            {...form.register("mobileNumber")}
          />
          <SubmitButton isPending={isSubmitting || isLeaving}>Create account</SubmitButton>
        </form>
      ) : (
        <div className="relative">
          <GoogleButton onCredential={receive} />
          {(isLoading || isLeaving) && (
            <div className="absolute inset-0 grid place-items-center bg-background/80">
              <Spinner />
            </div>
          )}
        </div>
      )}
      <FormError message={problem} />
      <FieldSeparator className="my-0">or use your email</FieldSeparator>
    </div>
  );
}
