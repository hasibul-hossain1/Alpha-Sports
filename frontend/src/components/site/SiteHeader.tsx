import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { AccountLink } from "./AccountLink";

export function SiteHeader() {
  return (
    <header className="relative z-20 bg-wall text-chalk">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-5 max-[22rem]:px-4 sm:px-8">
        <Link href="/" className="flex rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lit">
          <Logo className="max-[22rem]:text-sm" />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <AccountLink />
          <Button asChild className="bg-lit text-wall hover:bg-lit/85">
            <Link href="/book">Book a slot</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
