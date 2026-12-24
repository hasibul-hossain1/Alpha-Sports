import type { Metadata } from "next";
import { Suspense } from "react";
import { SlotDetails, SlotDetailsSkeleton } from "@/features/booking/SlotDetails";

export const metadata: Metadata = { title: "Session details" };

export const instant = true;

export default function SlotPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <Suspense fallback={<SlotDetailsSkeleton />}>
        <SlotDetails />
      </Suspense>
    </main>
  );
}
