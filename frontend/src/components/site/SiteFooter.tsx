import Link from "next/link";
import { Logo } from "@/components/Logo";
import { OpeningHours } from "@/features/field/OpeningHours";
import { turfAddress, turfPhone, turfPhoneLink } from "@/lib/turf";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-wall text-sidebar-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-5 py-10 text-sm sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div className="flex flex-col gap-3">
          <Logo className="text-base text-chalk" />
          <OpeningHours />
          {turfAddress && <p>{turfAddress}</p>}
          {turfPhone && (
            <a href={turfPhoneLink} className="w-fit py-1 underline-offset-4 hover:underline">
              {turfPhone}
            </a>
          )}
        </div>
        <nav aria-label="Footer" className="flex gap-6">
          <Link href="/book" className="py-1 underline-offset-4 hover:underline">
            Book a slot
          </Link>
          <Link href="/dashboard/bookings" className="py-1 underline-offset-4 hover:underline">
            My bookings
          </Link>
        </nav>
      </div>
    </footer>
  );
}
