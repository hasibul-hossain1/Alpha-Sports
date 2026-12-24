import type { Metadata } from "next";
import { FieldSettings } from "@/features/field/FieldSettings";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return <FieldSettings />;
}
