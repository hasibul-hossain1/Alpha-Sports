import type { Metadata } from "next";
import Link from "next/link";
import { Pitch } from "@/components/Pitch";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 px-5 py-12 text-center sm:py-16">
        <Pitch isFull className="grid aspect-[16/9] w-full place-items-center">
          <span className="font-stencil text-8xl leading-none font-bold sm:text-9xl">404</span>
        </Pitch>
        <h1 className="text-3xl">This page does not exist</h1>
        <p className="text-muted-foreground">The link may be old, or the address may have a typing mistake.</p>
        <Button asChild size="lg">
          <Link href="/">Go to the home page</Link>
        </Button>
      </main>
      <SiteFooter />
    </>
  );
}
