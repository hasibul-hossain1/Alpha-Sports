import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8">
        <h1 className="text-3xl">Dashboard</h1>
      </main>
    </>
  );
}
