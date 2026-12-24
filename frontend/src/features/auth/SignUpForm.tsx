"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormError, showApiError } from "@/components/form/FormError";
import { PasswordField } from "@/components/form/PasswordField";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { useSignInMutation, useSignUpMutation } from "./authApi";
import { signUpSchema } from "./schemas";
import { useSignedIn } from "./useSignedIn";

export function SignUpForm() {
  const [signUp] = useSignUpMutation();
  const [signIn] = useSignInMutation();
  const { onSignedIn, isLeaving } = useSignedIn();
  const form = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", mobileNumber: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      await signUp(values).unwrap();
      onSignedIn(await signIn({ email: values.email, password: values.password }).unwrap());
      toast.success("Account created. Check your email for a link to verify it.");
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <TextField label="Name" autoComplete="name" error={errors.name?.message} {...form.register("name")} />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...form.register("email")}
      />
      <TextField
        label="Mobile number"
        type="tel"
        autoComplete="tel"
        hint="The turf calls this number if something changes."
        error={errors.mobileNumber?.message}
        {...form.register("mobileNumber")}
      />
      <PasswordField
        label="Password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        {...form.register("password")}
      />
      <SubmitButton size="lg" isPending={isSubmitting || isLeaving}>
        Create account
      </SubmitButton>
    </form>
  );
}
