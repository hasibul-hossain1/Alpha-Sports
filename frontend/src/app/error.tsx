"use client";

import { ErrorState } from "@/components/data/ErrorState";

// Shown in place of a page that breaks while it is drawn.
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-xl px-5 py-16">
      <ErrorState error={error} onRetry={retry} />
    </div>
  );
}
