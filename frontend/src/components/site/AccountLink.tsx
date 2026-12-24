"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetMeQuery } from "@/features/auth/authApi";

export function AccountLink() {
  const { data: user, isUninitialized, isLoading } = useGetMeQuery();
  if (isUninitialized || isLoading) return <Skeleton className="h-9 w-20 bg-chalk/15" />;
  return (
    <Button asChild variant="ghost" className="px-3 text-chalk hover:bg-chalk/10 hover:text-chalk">
      {user ? <Link href="/dashboard">Dashboard</Link> : <Link href="/sign-in">Sign in</Link>}
    </Button>
  );
}
