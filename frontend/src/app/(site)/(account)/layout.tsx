import Image from "next/image";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ForgetOnLeave } from "@/features/auth/ForgetOnLeave";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,31rem)_1fr]">
      <main className="flex flex-col items-center justify-center px-5 py-12 sm:px-12 lg:min-h-[44rem]">
        {/* As wide as Google's button can be, so that the button lines up with the fields. */}
        <div className="flex w-full max-w-[400px] flex-col gap-8">
          <Suspense fallback={<FormSkeleton />}>
            <ForgetOnLeave>{children}</ForgetOnLeave>
          </Suspense>
        </div>
      </main>
      <div className="relative hidden lg:block">
        <Image
          src="/turf.jpg"
          alt=""
          fill
          loading="eager"
          sizes="(min-width: 1024px) 60vw, 1px"
          className="object-cover object-[18%_50%]"
        />
      </div>
    </div>
  );
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-hidden="true">
      <Skeleton className="h-10 w-56" />
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
      <Skeleton className="h-12" />
    </div>
  );
}
