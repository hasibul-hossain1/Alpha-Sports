import { cn } from "@/lib/utils";

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

type DayPickerProps = { days: string[]; selected: string; onSelect: (date: string) => void };

export function DayPicker({ days, selected, onSelect }: DayPickerProps) {
  return (
    <div
      role="group"
      aria-label="Choose a day"
      className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0"
    >
      {days.map((day, index) => (
        <button
          key={day}
          type="button"
          aria-pressed={day === selected}
          onClick={() => onSelect(day)}
          className={cn(
            "flex min-w-18 flex-1 flex-col items-center rounded-lg border bg-card px-3 py-2.5 text-sm transition-colors",
            "hover:border-input focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            day === selected && "border-wall bg-wall text-chalk hover:border-wall",
          )}
        >
          <span>{index === 0 ? "Today" : weekday.format(new Date(day))}</span>
          <span className={cn("font-stencil text-4xl leading-none font-bold", day === selected && "text-lit")}>
            {Number(day.slice(8))}
          </span>
          <span className={day === selected ? "" : "text-muted-foreground"}>{month.format(new Date(day))}</span>
        </button>
      ))}
    </div>
  );
}
