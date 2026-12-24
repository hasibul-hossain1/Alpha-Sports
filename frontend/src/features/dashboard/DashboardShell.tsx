"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { Logo } from "@/components/Logo";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMeQuery } from "@/features/auth/authApi";
import { UserContext } from "@/features/auth/UserContext";
import { getSignInPath } from "@/lib/paths";
import { DashboardSidebar } from "./DashboardSidebar";
import { canOpen } from "./navigation";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { data: user, error, refetch } = useGetMeQuery();
  const pathname = usePathname();
  const router = useRouter();

  // The session ended while the dashboard was open.
  useEffect(() => {
    if (user === null) router.replace(getSignInPath(window.location.pathname + window.location.search));
  }, [user, router]);

  if (!user && error) {
    return (
      <main className="mx-auto w-full max-w-xl px-5 py-20">
        <ErrorState error={error} onRetry={refetch} />
      </main>
    );
  }
  if (!user) return <DashboardSkeleton />;

  return (
    <UserContext value={user}>
      <SidebarProvider defaultOpen={!document.cookie.includes("sidebar_state=false")}>
        <a
          href="#content"
          className="sr-only z-50 rounded-lg bg-wall px-4 py-2 text-chalk focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to the page
        </a>
        <DashboardSidebar />
        <SidebarInset className="min-w-0">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-background px-3 sm:px-5">
            <SidebarTrigger />
            <Logo className="lg:hidden" />
          </header>
          <div id="content" className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-8">
            {canOpen(pathname, user.role) ? (
              children
            ) : (
              <EmptyState title="Your role cannot open this page" description="Ask an admin if you need it." />
            )}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </UserContext>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="flex flex-1" aria-hidden="true">
      <div className="hidden w-64 bg-sidebar lg:block" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-20 sm:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-56" />
        <Skeleton className="h-32" />
      </div>
    </div>
  );
}
