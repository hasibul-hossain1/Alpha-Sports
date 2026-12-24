"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ErrorState } from "@/components/data/ErrorState";
import { FormError, showApiError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextField } from "@/components/form/TextField";
import { PageHeader } from "@/components/PageHeader";
import { Panel } from "@/components/Panel";
import { Skeleton } from "@/components/ui/skeleton";
import { timeOfDay } from "@/lib/schemas";
import { useGetFieldQuery, useUpdateFieldMutation, type Field } from "./fieldApi";

const fieldSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(255),
  size: z.string().trim().max(255),
  openTime: timeOfDay,
  closeTime: timeOfDay,
});

export function FieldSettings() {
  const { data: field, error, refetch } = useGetFieldQuery();
  return (
    <>
      <PageHeader title="Settings" description="Customers see these on the website." />
      <div className="max-w-xl">
        {field ? (
          <Panel title="The field">
            <FieldForm field={field} />
          </Panel>
        ) : error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : (
          <Skeleton className="h-96" />
        )}
      </div>
    </>
  );
}

function FieldForm({ field }: { field: Field }) {
  const [updateField] = useUpdateFieldMutation();
  const form = useForm({
    resolver: zodResolver(fieldSchema),
    values: { ...field, size: field.size ?? "" },
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const submit = form.handleSubmit(async ({ size, ...values }) => {
    try {
      await updateField({ ...values, size: size || null }).unwrap();
      toast.success("Settings saved.");
    } catch (error) {
      showApiError(form, error);
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <FormError message={errors.root?.message} />
      <TextField label="Name" error={errors.name?.message} {...form.register("name")} />
      <TextField
        label="Size"
        hint="Optional, for example 5-a-side."
        error={errors.size?.message}
        {...form.register("size")}
      />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Opens" type="time" error={errors.openTime?.message} {...form.register("openTime")} />
        <TextField label="Closes" type="time" error={errors.closeTime?.message} {...form.register("closeTime")} />
      </div>
      <p className="text-sm text-muted-foreground">
        A closing time after midnight belongs to the same day. Every slot must fit between these times.
      </p>
      <SubmitButton className="w-fit" isPending={isSubmitting} disabled={!isDirty}>
        Save settings
      </SubmitButton>
    </form>
  );
}
