import { formatMoney } from "@/lib/money";
import { formatTimeRange, getNextDayNote } from "./slotTime";
import type { AvailableSlot } from "./types";

type SlotChoiceProps = {
  slots: AvailableSlot[];
  date: string;
  selected: string | null;
  onSelect: (slotId: string) => void;
};

// Free times as choices in a form.
export function SlotChoice({ slots, date, selected, onSelect }: SlotChoiceProps) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Time</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {slots.map((slot) => {
          const nextDay = getNextDayNote(slot, date);
          return (
            <label
              key={slot.slotId}
              className="flex items-center justify-between gap-3 rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm has-checked:border-turf has-checked:bg-turf has-checked:text-chalk has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="slot"
                value={slot.slotId}
                checked={slot.slotId === selected}
                onChange={() => onSelect(slot.slotId)}
                className="sr-only"
              />
              <span className="font-medium">
                {formatTimeRange(slot)}
                {nextDay && <span className="block font-normal">{nextDay}</span>}
              </span>
              <span className="tabular-nums">{formatMoney(slot.price)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
