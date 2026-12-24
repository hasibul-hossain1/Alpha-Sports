import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardShell, DashboardSkeleton } from "@/features/dashboard/DashboardShell";

export const metadata: Metadata = { robots: { index: false } };

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
