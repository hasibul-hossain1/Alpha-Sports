"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { DataTable, type Column } from "@/components/data/DataTable";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { formatMoney } from "@/lib/money";
import { groupDays, type Bar as MoneyBar } from "./groupDays";
import type { ReportDay } from "./reportApi";

const compact = new Intl.NumberFormat("en-US", { notation: "compact" });
const formatShort = (taka: number) => `৳${compact.format(taka)}`;

const columns: Column<MoneyBar>[] = [
  { header: "Date", cell: (bar) => bar.title },
  { header: "Games", isNumber: true, cell: (bar) => bar.bookings },
  { header: "Received", isNumber: true, cell: (bar) => formatMoney(bar.received) },
  { header: "Returned", isNumber: true, cell: (bar) => formatMoney(bar.refunded) },
];

export function MoneyChart({ days }: { days: ReportDay[] }) {
  const bars = groupDays(days);
  // From one lakh on, whole amounts are too long for the axis.
  const isLarge = bars.some((bar) => bar.received >= 100_000);
  return (
    <>
      <ChartContainer config={{ received: { label: "Received", color: "var(--chart-1)" } }} className="aspect-auto h-72 [&_.recharts-surface]:rounded-sm [&_.recharts-surface:focus-visible]:ring-2 [&_.recharts-surface:focus-visible]:ring-ring">
        <BarChart data={bars} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={20}
            interval="equidistantPreserveStart"
          />
          <YAxis width={58} tickLine={false} axisLine={false} tickFormatter={isLarge ? formatShort : formatMoney} allowDecimals={false} />
          <ChartTooltip content={({ active, payload }) => active && <BarDetails bar={payload[0]?.payload as MoneyBar} />} />
          <Bar
            dataKey="received"
            fill="var(--color-received)"
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
      <details>
        <summary className="w-fit text-sm font-medium text-primary underline underline-offset-4">Show as a table</summary>
        <div className="mt-4 max-h-96 overflow-y-auto">
          <DataTable label="Money received" columns={columns} rows={bars} />
        </div>
      </details>
    </>
  );
}

function BarDetails({ bar }: { bar?: MoneyBar }) {
  if (!bar) return null;
  return (
    <div className="flex flex-col gap-1 rounded-lg border bg-popover px-3 py-2 text-sm shadow-md">
      <span className="text-muted-foreground">{bar.title}</span>
      <span>
        <strong className="font-semibold">{formatMoney(bar.received)}</strong> received
      </span>
      {bar.refunded > 0 && (
        <span>
          <strong className="font-semibold">{formatMoney(bar.refunded)}</strong> returned
        </span>
      )}
      <span>
        <strong className="font-semibold">{bar.bookings}</strong> {bar.bookings === 1 ? "game" : "games"}
      </span>
    </div>
  );
}
