"use client";

import { useId } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetFieldQuery } from "@/features/field/fieldApi";
import { useListSportsQuery } from "@/features/sport/sportApi";
import { formatTimeOfDay } from "@/lib/date";
import { cn } from "@/lib/utils";
import { SprayWall } from "./SprayWall";

// The sports are stencilled on the wall, like the portraits in the photo.
export function Wall() {
  const { data: sports = [], isLoading } = useListSportsQuery("active");
  const { data: field } = useGetFieldQuery();

  return (
    <SprayWall>
      <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-5 py-16 sm:px-8 md:grid-cols-[3fr_2fr] md:gap-16 md:py-24">
        <div className="flex flex-col gap-5">
          <h2 className="text-3xl sm:text-4xl">What you can play</h2>
          {isLoading ? (
            <Skeleton className="h-17 bg-chalk/10 sm:h-23 lg:h-30" />
          ) : (
            <ul className="font-stencil text-7xl leading-[0.95] font-extrabold break-words uppercase sm:text-8xl lg:text-9xl">
              {sports.map((sport) => (
                <li key={sport.id}>{sport.name}</li>
              ))}
            </ul>
          )}
        </div>
        <dl className="flex flex-col gap-6 self-end">
          <Fact term="Open every day">
            {field ? `${formatTimeOfDay(field.openTime)} to ${formatTimeOfDay(field.closeTime)}` : "See the free times"}
          </Fact>
          {field?.size && <Fact term="Size">{field.size}</Fact>}
          <Fact term="Under a roof">Rain does not stop a game.</Fact>
          <Fact term="Floodlit">Late games are as bright as morning ones.</Fact>
        </dl>
        <Spray className="-top-24 left-0 text-spray-red md:-left-32" />
        <Spray className="-right-56 -bottom-40 text-spray-blue md:right-[36%]" />
      </div>
    </SprayWall>
  );
}

function Fact({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-chalk/25 pt-3">
      <dt className="text-lg font-semibold">{term}</dt>
      <dd className="text-sidebar-foreground">{children}</dd>
    </div>
  );
}

// A cloud of spray paint. The filter keeps a dot of it only where the cloud is denser than some random noise, so the
// middle is solid and the edge breaks up into speckles.
function Spray({ className }: { className: string }) {
  const id = useId();
  return (
    <svg aria-hidden="true" viewBox="0 0 400 400" className={cn("absolute -z-20 w-[26rem] max-w-none md:w-[44rem]", className)}>
      <defs>
        <radialGradient id={`${id}cloud`}>
          <stop offset="0.15" stopOpacity="0.8" />
          <stop offset="1" stopOpacity="0.1" />
        </radialGradient>
        <filter id={`${id}speckle`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" result="noise" />
          <feComposite in="SourceAlpha" in2="noise" operator="arithmetic" k2="1" k3="-1" />
          <feComponentTransfer result="dots">
            <feFuncA type="linear" slope="6" />
          </feComponentTransfer>
          <feFlood floodColor="currentColor" floodOpacity="0.75" />
          <feComposite in2="dots" operator="in" />
        </filter>
      </defs>
      <circle cx="200" cy="200" r="190" fill={`url(#${id}cloud)`} filter={`url(#${id}speckle)`} />
    </svg>
  );
}
