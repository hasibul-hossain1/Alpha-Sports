"use client";

import { DataTable, type Column } from "@/components/data/DataTable";
import { ErrorState } from "@/components/data/ErrorState";
import { DateRangeFilter, FilterRow, SelectFilter } from "@/components/data/Filters";
import { Stats, StatsSkeleton } from "@/components/data/Stats";
import { PageHeader } from "@/components/PageHeader";
import { Panel } from "@/components/Panel";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/features/booking/StatusBadge";
import { bookingStatuses } from "@/features/booking/types";
import { useToday } from "@/features/field/useToday";
import { addDays, isDate } from "@/lib/date";
import { formatMoney } from "@/lib/money";
import { useUrlParams } from "@/lib/useUrlParams";
import { cn } from "@/lib/utils";
import { MoneyChart } from "./MoneyChart";
import { useGetReportQuery, type Report } from "./reportApi";

function getPresets(today: string) {
  return [
    { label: "Last 7 days", from: addDays(today, -6), to: today },
    { label: "Last 30 days", from: addDays(today, -29), to: today },
    { label: "This month", from: `${today.slice(0, 7)}-01`, to: today },
    { label: "This year", from: `${today.slice(0, 4)}-01-01`, to: today },
  ];
}

export function Reports() {
  const { params, setParams } = useUrlParams();
  const today = useToday();
  const presets = getPresets(today);
  const read = (name: string, fallback: string) => {
    const value = params.get(name);
    return isDate(value) ? value : fallback;
  };
  const from = read("from", addDays(today, -29));
  const to = read("to", today);
  const preset = presets.find((item) => item.from === from && item.to === to);
  const { data: report, error, isFetching, refetch } = useGetReportQuery({ from, to });

  return (
    <>
      <PageHeader
        title="Reports"
        description="Games count on the day they are played. Money counts on the day it was paid."
      />
      <FilterRow>
        <div className="col-span-2">
          <SelectFilter
            label="Period"
            value={preset?.label ?? ""}
            onChange={(label) => {
              const chosen = presets.find((item) => item.label === label);
              if (chosen) setParams({ from: chosen.from, to: chosen.to });
            }}
          >
            {!preset && <option value="">Your own dates</option>}
            {presets.map(({ label }) => (
              <option key={label}>{label}</option>
            ))}
          </SelectFilter>
        </div>
        <DateRangeFilter from={from} to={to} onChange={(change) => setParams({ from, to, ...change })} />
      </FilterRow>
      {error && !isFetching ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !report ? (
        <>
          <StatsSkeleton />
          <Skeleton className="h-96" />
        </>
      ) : (
        <div aria-busy={isFetching} className={cn("flex flex-col gap-6", isFetching && "opacity-60")}>
          <Figures report={report} />
        </div>
      )}
    </>
  );
}

type Channel = Report["money"]["byChannel"][number] & { id: string };

const channelColumns: Column<Channel>[] = [
  { header: "Paid by", cell: ({ channel }) => <span className="font-medium">{channel}</span> },
  { header: "Received", isNumber: true, cell: ({ received }) => formatMoney(received) },
  { header: "Returned", isNumber: true, cell: ({ refunded }) => formatMoney(refunded) },
  { header: "Kept", isNumber: true, cell: ({ net }) => formatMoney(net) },
];

function Figures({ report: { money, bookings, sports, days } }: { report: Report }) {
  return (
    <>
      <Stats
        label="Figures for this period"
        stats={[
          { label: "Received", value: formatMoney(money.received) },
          { label: "Returned", value: formatMoney(money.refunded) },
          { label: "Kept", value: formatMoney(money.net) },
          { label: "Games", value: bookings.byStatus.Confirmed + bookings.byStatus.Completed },
          { label: "Still to collect", value: formatMoney(bookings.dueLeft) },
        ]}
      />
      <Panel title="Money received">
        {money.received > 0 ? (
          <MoneyChart days={days} />
        ) : (
          <p className="text-sm text-muted-foreground">Nothing was paid in this period.</p>
        )}
      </Panel>
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Panel title="Sports">
          {sports.length > 0 ? (
            <SportBars sports={sports} />
          ) : (
            <p className="text-sm text-muted-foreground">No games in this period.</p>
          )}
        </Panel>
        <Panel title="Bookings by status">
          <dl className="grid gap-3">
            {bookingStatuses.map((status) => (
              <div key={status} className="flex items-center justify-between">
                <dt>
                  <StatusBadge status={status} />
                </dt>
                <dd className="font-medium tabular-nums">{bookings.byStatus[status]}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
      {money.byChannel.length > 0 && (
        <Panel title="How customers paid">
          <DataTable
            label="How customers paid"
            columns={channelColumns}
            rows={money.byChannel.map((row) => ({ ...row, id: row.channel }))}
          />
        </Panel>
      )}
    </>
  );
}

// The API sends the most played sport first.
function SportBars({ sports }: { sports: Report["sports"] }) {
  const most = sports[0]?.bookings ?? 1;
  return (
    <ul className="flex flex-col gap-4 text-sm">
      {sports.map(({ name, bookings, value }) => (
        <li key={name} className="flex flex-col gap-1.5">
          <span className="flex justify-between gap-4">
            <span className="font-medium">{name}</span>
            <span className="text-muted-foreground tabular-nums">
              {bookings} {bookings === 1 ? "game" : "games"}, {formatMoney(value)}
            </span>
          </span>
          <span aria-hidden="true" className="h-2 rounded-r-sm bg-chart-1" style={{ width: `${(bookings / most) * 100}%` }} />
        </li>
      ))}
    </ul>
  );
}
