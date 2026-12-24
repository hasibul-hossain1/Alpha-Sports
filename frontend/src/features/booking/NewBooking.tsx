"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { FieldNote, TextField } from "@/components/form/TextField";
import { FormError, showApiError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { PageHeader } from "@/components/PageHeader";
import { Panel } from "@/components/Panel";
import { Skeleton } from "@/components/ui/skeleton";
import { useToday } from "@/features/field/useToday";
import { SportPicker } from "@/features/sport/SportPicker";
import { isDate } from "@/lib/date";
import { mobileNumber } from "@/lib/schemas";
import { useUrlParams } from "@/lib/useUrlParams";
import { useCreateBookingMutation, useGetAvailabilityQuery } from "./bookingApi";
import { SlotChoice } from "./SlotChoice";

const customerSchema = z.object({
  name: z.string().trim().min(1, "Enter the customer's name.").max(255),
  phone: mobileNumber,
  sportId: z.string().min(1, "Choose a sport."),
});

// Staff book for someone who phones or walks in. The booking is confirmed at once, and any day can be chosen.
export function NewBooking() {
  const router = useRouter();
  const { params, setParams } = useUrlParams();
  const requested = params.get("date");
  const today = useToday();
  const date = isDate(requested) ? requested : today;
  const { currentData, error, refetch } = useGetAvailabilityQuery(date, { refetchOnMountOrArgChange: true });
  const free = currentData?.slots.filter((slot) => slot.isAvailable) ?? [];
  const slot = free.find(({ slotId }) => slotId === params.get("slot"));

  const [createBooking] = useCreateBookingMutation();
  const [isLeaving, startLeaving] = useTransition();
  const form = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: { name: "", phone: "", sportId: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const sportId = useWatch({ control: form.control, name: "sportId" });

  const submit = form.handleSubmit(async ({ name, phone, sportId: chosenSport }) => {
    if (!slot) {
      form.setError("root", { message: "Choose a free time first." });
      return;
    }
    try {
      const booking = await createBooking({
        date,
        slotId: slot.slotId,
        sportId: chosenSport,
        customer: { name, phone },
      }).unwrap();
      toast.success(`Booked for ${name}.`);
      form.reset();
      startLeaving(() => router.push(`/dashboard/bookings/${booking.id}`));
    } catch (problem) {
      showApiError(form, problem);
    }
  });

  return (
    <>
      <PageHeader title="New booking" description="For a customer who phones or walks in." />
      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <Panel title="When">
          <TextField
            label="Day"
            type="date"
            className="w-fit"
            min={today}
            value={date}
            onChange={(event) => setParams({ date: event.target.value, slot: null })}
          />
          {!currentData && error ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : !currentData ? (
            <Skeleton className="h-52" />
          ) : free.length === 0 ? (
            <EmptyState title="No free times on this day" description="Choose another day." />
          ) : (
            <SlotChoice
              slots={free}
              date={date}
              selected={slot?.slotId ?? null}
              onSelect={(slotId) => setParams({ slot: slotId })}
            />
          )}
        </Panel>
        <Panel title="Customer">
          <FormError message={errors.root?.message} />
          <TextField label="Name" autoComplete="off" error={errors.name?.message} {...form.register("name")} />
          <TextField
            label="Mobile number"
            type="tel"
            autoComplete="off"
            error={errors.phone?.message}
            {...form.register("phone")}
          />
          <div className="flex flex-col gap-2">
            <SportPicker
              label="Sport"
              selected={sportId}
              onSelect={(id) => form.setValue("sportId", id, { shouldValidate: true })}
            />
            <FieldNote id="sport-note" error={errors.sportId?.message} />
          </div>
          <SubmitButton size="lg" isPending={isSubmitting || isLeaving}>
            Book for this customer
          </SubmitButton>
        </Panel>
      </form>
    </>
  );
}
