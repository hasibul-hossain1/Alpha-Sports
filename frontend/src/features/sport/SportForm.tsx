"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormError, showApiError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { useCreateSportMutation, useUpdateSportMutation, type Sport } from "./sportApi";

const sportSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(255),
  sortOrder: z.number("Enter a number.").int("Use a whole number."),
});

// Adds a sport, or changes the given one.
export function SportForm({ sport, onDone }: { sport?: Sport; onDone: () => void }) {
  const [createSport] = useCreateSportMutation();
  const [updateSport] = useUpdateSportMutation();
  const form = useForm({
    resolver: zodResolver(sportSchema),
    defaultValues: { name: sport?.name ?? "", sortOrder: sport?.sortOrder ?? 0 },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      await (sport ? updateSport({ id: sport.id, ...values }) : createSport(values)).unwrap();
      toast.success(sport ? "Sport saved." : `${values.name} added.`);
      onDone();
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <TextField label="Name" error={errors.name?.message} {...form.register("name")} />
      <TextField
        label="Order"
        type="number"
        inputMode="numeric"
        hint="Lower numbers come first."
        error={errors.sortOrder?.message}
        {...form.register("sortOrder", { valueAsNumber: true })}
      />
      <SubmitButton isPending={isSubmitting}>{sport ? "Save sport" : "Add sport"}</SubmitButton>
    </form>
  );
}
