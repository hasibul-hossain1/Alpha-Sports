import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { BookingRules } from "@/features/booking/BookingRules";
import { BookingSteps } from "@/features/home/BookingSteps";
import { DayScene, DaySceneSkeleton } from "@/features/home/day/DayScene";
import { FieldScene } from "@/features/home/field/FieldScene";
import { FreeTimes, FreeTimesSkeleton } from "@/features/home/FreeTimes";
import { GrassScene } from "@/features/home/grass/GrassScene";
import { Hero } from "@/features/home/Hero";
import { PenaltyGame } from "@/features/home/penalty/PenaltyGame";
import { TeamMaker } from "@/features/home/teams/TeamMaker";
import { Wall } from "@/features/home/wall/Wall";

export const metadata: Metadata = { title: { absolute: "Alpha Sports | Book the indoor turf online" } };

export const instant = true;

export default function HomePage() {
  return (
    <main>
      <Hero />
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_2fr] lg:gap-16 lg:py-16">
        <div className="flex flex-col items-start gap-6">
          <p className="text-xl leading-snug text-pretty sm:text-2xl sm:leading-snug">
            One indoor field under floodlights, for you and your team. Pick a time, pay the advance online, and turn up
            to play.
          </p>
          <Button asChild size="lg">
            <Link href="/book">Book a slot</Link>
          </Button>
        </div>
        <Suspense fallback={<FreeTimesSkeleton />}>
          <FreeTimes />
        </Suspense>
      </div>
      <FieldScene />
      <PenaltyGame />
      <Suspense fallback={<DaySceneSkeleton />}>
        <DayScene />
      </Suspense>
      <BookingSteps />
      <TeamMaker />
      <Wall />
      <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-16 sm:px-8 md:py-24 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <h2 className="text-3xl sm:text-4xl">Before you book</h2>
        <BookingRules />
      </section>
      <GrassScene />
    </main>
  );
}
