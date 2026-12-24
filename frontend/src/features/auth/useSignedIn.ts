"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { getSafePath } from "@/lib/paths";
import { api } from "@/store/api";
import { useAppDispatch } from "@/store/store";
import { authApi } from "./authApi";
import type { User } from "./types";

// Call onSignedIn after a successful sign-in. It opens the page the visitor wanted, and isLeaving stays true until that
// page is on the screen, so the button can stay busy.
export function useSignedIn() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [isLeaving, startLeaving] = useTransition();

  const onSignedIn = (user: User) => {
    // Drops anything that was loaded for someone else.
    dispatch(api.util.resetApiState());
    dispatch(authApi.util.upsertQueryData("getMe", undefined, user));
    startLeaving(() => router.replace(getSafePath(next)));
  };
  return { onSignedIn, isLeaving };
}
