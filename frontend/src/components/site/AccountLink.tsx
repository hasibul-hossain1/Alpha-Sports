"use client";

import { CircleUserRoundIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMeQuery } from "@/features/auth/authApi";

export function AccountLink() {
  const { data: user, isUninitialized, isLoading } = useGetMeQuery();
  if (isUninitialized || isLoading) return <Skeleton className="h-9 w-10 bg-chalk/15 sm:w-20" />;
  // Phones have room for the icon only. The words stay readable to screen readers.
  return (
    <Button asChild variant="ghost" className="px-3 text-chalk hover:bg-chalk/10 hover:text-chalk">
      <Link href={user ? "/dashboard" : "/sign-in"}>
        <CircleUserRoundIcon className="size-5 sm:hidden" />
        <span className="max-sm:sr-only">{user ? "Dashboard" : "Sign in"}</span>
      </Link>
    </Button>
  );
}
