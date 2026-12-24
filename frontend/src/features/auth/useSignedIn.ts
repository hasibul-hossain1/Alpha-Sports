"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { getSafePath } from "@/lib/paths";
import { api } from "@/store/api";
import { useAppDispatch } from "@/store/store";
import { authApi } from "./authApi";
import type { User } from "./types";

// Call the returned function after a successful sign-in. It opens the page the visitor wanted.
export function useSignedIn(): (user: User) => void {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const next = useSearchParams().get("next");

  return (user) => {
    // Drops anything that was loaded for someone else.
    dispatch(api.util.resetApiState());
    dispatch(authApi.util.upsertQueryData("getMe", undefined, user));
    router.replace(getSafePath(next));
  };
}
