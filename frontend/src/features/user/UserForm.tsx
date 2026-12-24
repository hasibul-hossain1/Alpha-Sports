"use client";

import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormError, showApiError } from "@/components/form/FormError";
import { SelectField } from "@/components/form/SelectField";
import { SubmitButton } from "@/components/form/SubmitButton";
import type { UserRole, UserStatus } from "@/features/auth/types";
import { useUpdateUserMutation, type ListedUser } from "./userApi";

export function UserForm({ user, onDone }: { user: ListedUser; onDone: () => void }) {
  const [updateUser] = useUpdateUserMutation();
  const form = useForm<{ role: UserRole; status: UserStatus }>({
    defaultValues: { role: user.role, status: user.status },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      await updateUser({ id: user.id, ...values }).unwrap();
      toast.success(`${user.name} saved.`);
      onDone();
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <SelectField label="Role" {...form.register("role")}>
        <option value="Player">Player: books for themselves</option>
        <option value="Staff">Staff: runs bookings and the turf</option>
        <option value="Admin">Admin: everything, including money and users</option>
      </SelectField>
      <SelectField
        label="Account"
        hint="A suspended user is signed out at once and cannot sign in."
        {...form.register("status")}
      >
        <option>Active</option>
        <option>Suspended</option>
      </SelectField>
      <SubmitButton isPending={isSubmitting}>Save user</SubmitButton>
    </form>
  );
}
