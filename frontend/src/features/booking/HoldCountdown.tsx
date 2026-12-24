"use client";

import { useEffect, useEffectEvent } from "react";
import { formatTime } from "@/lib/date";
import { useNow } from "@/lib/useNow";

// Counts down to the moment when an unpaid booking loses its slot.
export function HoldCountdown({ expiresAt, onEnd }: { expiresAt: string; onEnd: () => void }) {
  const secondsLeft = Math.max(0, Math.ceil((Date.parse(expiresAt) - useNow()) / 1000));
  const hasEnded = secondsLeft === 0;
  const tellParent = useEffectEvent(onEnd);

  useEffect(() => {
    if (hasEnded) tellParent();
  }, [hasEnded]);

  return (
    <p className="flex items-center gap-4">
      <span role="timer" className="font-stencil text-5xl leading-none font-bold tabular-nums">
        {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
      </span>
      <span className="text-sm">Pay before {formatTime(expiresAt)}, or someone else can take this time.</span>
    </p>
  );
}
