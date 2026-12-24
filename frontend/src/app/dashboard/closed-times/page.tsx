import type { Metadata } from "next";
import { ClosureList } from "@/features/closure/ClosureList";

export const metadata: Metadata = { title: "Closed times" };

export default function ClosedTimesPage() {
  return <ClosureList />;
}
