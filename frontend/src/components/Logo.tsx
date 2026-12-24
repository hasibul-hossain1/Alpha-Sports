import { cn } from "@/lib/utils";

// The mark is the centre circle of a pitch.
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-bold whitespace-nowrap [font-stretch:115%]", className)}>
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="6" className="fill-turf" />
        <path d="M16 0v32" className="stroke-chalk" strokeWidth="2.5" />
        <circle cx="16" cy="16" r="8.5" fill="none" className="stroke-chalk" strokeWidth="2.5" />
        <circle cx="16" cy="16" r="2.6" className="fill-lit" />
      </svg>
      Alpha Sports
    </span>
  );
}
