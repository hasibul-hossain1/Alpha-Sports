"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { toApiError } from "@/store/api";

type ActiveSwitchProps = {
  // Read by screen readers, for example "Offer Football".
  label: string;
  isActive: boolean;
  onChange: (isActive: boolean) => Promise<unknown>;
};

// Turns a row on or off. It shows the new state at once and goes back when the API refuses.
export function ActiveSwitch({ label, isActive, onChange }: ActiveSwitchProps) {
  const [wanted, setWanted] = useState<boolean | null>(null);

  const change = async (next: boolean) => {
    setWanted(next);
    try {
      await onChange(next);
    } catch (error) {
      toast.error(toApiError(error).message);
    } finally {
      setWanted(null);
    }
  };

  return (
    <Switch
      aria-label={label}
      checked={wanted ?? isActive}
      disabled={wanted !== null}
      onCheckedChange={(next) => void change(next)}
    />
  );
}
