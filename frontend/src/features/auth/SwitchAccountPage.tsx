"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

// Links between signing in and signing up, and keeps the page the visitor was on the way to.
export function SwitchAccountPage({ to, children }: { to: "/sign-in" | "/sign-up"; children: React.ReactNode }) {
  const next = useSearchParams().get("next");
  return (
    <Link
      href={next ? `${to}?next=${encodeURIComponent(next)}` : to}
      className="font-medium text-primary underline underline-offset-4"
    >
      {children}
    </Link>
  );
}
