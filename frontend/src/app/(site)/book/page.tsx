import type { Metadata } from "next";
import { Suspense } from "react";
import { SlotPicker, SlotsSkeleton } from "@/features/booking/SlotPicker";

export const metadata: Metadata = {
  title: "Book a slot",
  description: "See the free times at Alpha Sports for the next seven days.",
};

export const instant = true;

export default function BookPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl sm:text-4xl">Pick a time to play</h1>
        <p className="text-muted-foreground">Green means free. The price is for the whole session.</p>
      </div>
      <Suspense fallback={<SlotsSkeleton />}>
        <SlotPicker />
      </Suspense>
    </main>
  );
}
