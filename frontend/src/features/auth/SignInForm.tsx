"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { FormError, showApiError } from "@/components/form/FormError";
import { PasswordField } from "@/components/form/PasswordField";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { useSignInMutation } from "./authApi";
import { signInSchema } from "./schemas";
import { useSignedIn } from "./useSignedIn";

export function SignInForm() {
  const [signIn] = useSignInMutation();
  const { onSignedIn, isLeaving } = useSignedIn();
  const form = useForm({ resolver: zodResolver(signInSchema), defaultValues: { email: "", password: "" } });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      onSignedIn(await signIn(values).unwrap());
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register("password")}
      />
      <SubmitButton size="lg" isPending={isSubmitting || isLeaving}>
        Sign in
      </SubmitButton>
      <Link href="/forgot-password" className="w-fit py-0.5 text-sm text-primary underline underline-offset-4">
        Forgot your password?
      </Link>
    </form>
  );
}
