"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { FormError, showApiError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useForgotPasswordMutation } from "./authApi";
import { forgotPasswordSchema } from "./schemas";

export function ForgotPasswordForm() {
  const [sendLink, { isSuccess }] = useForgotPasswordMutation();
  const form = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      await sendLink(values).unwrap();
    } catch (error) {
      showApiError(form, error);
    }
  });

  if (isSuccess) {
    return (
      <Alert role="status">
        <MailIcon />
        <AlertTitle>Check your email</AlertTitle>
        <AlertDescription>
          If an account uses that address, the link is on its way. It works once, for 30 minutes.
        </AlertDescription>
      </Alert>
    );
  }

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
      <SubmitButton size="lg" isPending={isSubmitting}>
        Send the link
      </SubmitButton>
    </form>
  );
}
