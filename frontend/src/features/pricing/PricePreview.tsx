"use client";

import { useState } from "react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { DateFilter } from "@/components/data/Filters";
import { ListState } from "@/components/data/ListState";
import { useToday } from "@/features/field/useToday";
import { formatTimeOfDay } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { usePreviewPricesQuery, type SlotPrice } from "./pricingApi";

type Row = SlotPrice & { id: string };

const columns: Column<Row>[] = [
  { header: "Time", cell: (slot) => `${formatTimeOfDay(slot.startTime)} to ${formatTimeOfDay(slot.endTime)}` },
  { header: "Usual price", isNumber: true, cell: (slot) => formatMoney(slot.basePrice) },
  {
    header: "Price on this day",
    isNumber: true,
    cell: (slot) => <strong className="font-semibold">{formatMoney(slot.price)}</strong>,
  },
  {
    header: "Because of",
    cell: (slot) => slot.pricingRule?.name ?? <span className="text-muted-foreground">Usual price</span>,
  },
];

// Shows what customers pay on a day, so that overlapping special prices are easy to check.
export function PricePreview() {
  const today = useToday();
  const [chosen, setChosen] = useState<string>();
  const date = chosen ?? today;
  const { data, error, isFetching, refetch } = usePreviewPricesQuery(date, { skip: !date });
  const rows = data?.map((slot) => ({ ...slot, id: slot.slotId }));

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-xl">Check the prices of a day</h2>
        <DateFilter label="Day" value={date} onChange={setChosen} />
      </div>
      <ListState query={{ data: rows, error, refetch }} empty={{ title: "No slots are offered yet" }}>
        {(slots) => <DataTable label="Prices of the day" columns={columns} rows={slots} isStale={isFetching} />}
      </ListState>
    </section>
  );
}
