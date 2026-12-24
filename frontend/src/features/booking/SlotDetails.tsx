"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Pitch } from "@/components/Pitch";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMeQuery } from "@/features/auth/authApi";
import { isStaff } from "@/features/auth/types";
import { useToday } from "@/features/field/useToday";
import { useGetPaymentInfoQuery } from "@/features/payment/paymentApi";
import { SportPicker } from "@/features/sport/SportPicker";
import { formatLongDate, formatTime, isDate } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { getSignInPath } from "@/lib/paths";
import { toApiError } from "@/store/api";
import { draftCleared, sportPicked } from "@/store/bookingDraft";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { useCreateBookingMutation, useGetAvailabilityQuery } from "./bookingApi";
import { BookingRules } from "./BookingRules";
import { getNextDayNote } from "./slotTime";
import type { AvailableSlot } from "./types";

export function SlotDetails() {
  const { slotId } = useParams<{ slotId: string }>();
  const requested = useSearchParams().get("date");
  const today = useToday();
  const date = isDate(requested) ? requested : today;
  const { currentData, error, refetch } = useGetAvailabilityQuery(date, { refetchOnMountOrArgChange: true });
  const info = useGetPaymentInfoQuery();
  const slot = currentData?.slots.find((item) => item.slotId === slotId);

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" className="-ml-3 w-fit">
        <Link href={`/book?date=${date}`}>
          <ArrowLeftIcon /> All times on this day
        </Link>
      </Button>
      {slot && info.data ? (
        <SlotOffer slot={slot} date={date} advance={Math.min(info.data.advanceAmount, slot.price)} />
      ) : currentData && !slot ? (
        <EmptyState title="This time is no longer offered" description="Pick another one from the list." />
      ) : error && !currentData ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : info.error ? (
        <ErrorState error={info.error} onRetry={info.refetch} />
      ) : (
        <SlotDetailsSkeleton />
      )}
    </div>
  );
}

type SlotOfferProps = { slot: AvailableSlot; date: string; advance: number };

function SlotOffer({ slot, date, advance }: SlotOfferProps) {
  const nextDay = getNextDayNote(slot, date);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
      <Pitch isFull className="grid aspect-[4/3] place-items-center sm:aspect-[16/9]">
        <h1 className="flex flex-col items-center gap-1 text-center font-normal [font-stretch:100%]">
          <span className="font-stencil text-6xl leading-none font-bold sm:text-8xl">{formatTime(slot.startAt)}</span>
          <span className="text-base sm:text-lg">
            to {formatTime(slot.endAt)}
            {nextDay && `, ${nextDay}`}
          </span>
          <span className="mt-2 text-lg font-semibold sm:text-xl">{formatLongDate(date)}</span>
        </h1>
      </Pitch>
      {/* On phones the price and the button come before the rules. */}
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <BookingPanel slot={slot} date={date} advance={advance} />
      </div>
      <BookingRules advance={advance} />
    </div>
  );
}

function BookingPanel({ slot, date, advance }: SlotOfferProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const sportId = useAppSelector((state) => state.bookingDraft.sportId);
  const { data: user, isLoading: isLoadingUser } = useGetMeQuery();
  const [createBooking, { isLoading }] = useCreateBookingMutation();
  // True until the booking's own page is on the screen. By then this time already counts as taken, by this customer.
  const [isLeaving, startLeaving] = useTransition();
  const page = `/book/${slot.slotId}?date=${date}`;

  const book = async () => {
    if (!sportId) {
      toast.error("Choose what you are playing first.");
      return;
    }
    try {
      const booking = await createBooking({ date, slotId: slot.slotId, sportId }).unwrap();
      dispatch(draftCleared());
      startLeaving(() => router.push(`/dashboard/bookings/${booking.id}`));
    } catch (error) {
      toast.error(toApiError(error).message);
    }
  };

  return (
    <div className="flex flex-col gap-6 rounded-lg border bg-card p-5 sm:p-6">
      <dl className="flex flex-col gap-2">
        <Amount term="Price">{formatMoney(slot.price)}</Amount>
        <Amount term="Pay now to book">{formatMoney(advance)}</Amount>
        <Amount term="Pay at the turf">{formatMoney(slot.price - advance)}</Amount>
      </dl>
      {!slot.isAvailable && !isLeaving ? (
        <>
          <p role="status" className="font-medium text-destructive">
            This time is taken or has already started.
          </p>
          <Button asChild size="lg" variant="outline">
            <Link href={`/book?date=${date}`}>See other times</Link>
          </Button>
        </>
      ) : user && isStaff(user) ? (
        <Button asChild size="lg">
          <Link href={`/dashboard/bookings/new?date=${date}&slot=${slot.slotId}`}>Book it for a customer</Link>
        </Button>
      ) : (
        <>
          <SportPicker label="What are you playing?" selected={sportId} onSelect={(id) => dispatch(sportPicked(id))} />
          {isLoadingUser ? (
            <Skeleton className="h-11" />
          ) : user ? (
            <SubmitButton type="button" size="lg" isPending={isLoading || isLeaving} onClick={book}>
              Hold this time and pay
            </SubmitButton>
          ) : (
            <Button asChild size="lg">
              <Link href={getSignInPath(page)}>Sign in to book</Link>
            </Button>
          )}
        </>
      )}
    </div>
  );
}

function Amount({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 first:text-lg first:font-semibold">
      <dt>{term}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}

export function SlotDetailsSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start" aria-hidden="true">
      <Skeleton className="aspect-[4/3] sm:aspect-[16/9]" />
      <Skeleton className="h-80" />
    </div>
  );
}
