import { turfPhone, turfPhoneLink } from "@/lib/turf";

// Reads "Call the turf on 01712 345678", or "Call the turf" while no number is set.
export function CallTurf() {
  if (!turfPhone) return "Call the turf";
  return (
    <>
      Call the turf on{" "}
      <a href={turfPhoneLink} className="font-medium whitespace-nowrap text-primary underline underline-offset-4">
        {turfPhone}
      </a>
    </>
  );
}
