"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormError, showApiError } from "@/components/form/FormError";
import { PasswordField } from "@/components/form/PasswordField";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useResetPasswordMutation } from "./authApi";
import { resetPasswordSchema } from "./schemas";

export function ResetPasswordForm() {
  const token = useSearchParams().get("token");
  const router = useRouter();
  const [resetPassword] = useResetPasswordMutation();
  const [isLeaving, startLeaving] = useTransition();
  const form = useForm({ resolver: zodResolver(resetPasswordSchema), defaultValues: { password: "" } });
  const { errors, isSubmitting } = form.formState;

  if (!token) return <FormError message="This link is incomplete. Open the link from your email again." />;

  const submit = form.handleSubmit(async ({ password }) => {
    try {
      await resetPassword({ token, password }).unwrap();
      toast.success("Password saved. Sign in with your new password.");
      startLeaving(() => router.replace("/sign-in"));
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <PasswordField
        label="New password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        {...form.register("password")}
      />
      <SubmitButton size="lg" isPending={isSubmitting || isLeaving}>
        Save password
      </SubmitButton>
    </form>
  );
}
