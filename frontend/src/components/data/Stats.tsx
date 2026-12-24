import { Skeleton } from "@/components/ui/skeleton";

type Stat = { label: string; value: React.ReactNode; note?: string };

// A row of figures that share one frame, like a scoreboard.
export function Stats({ label, stats }: { label: string; stats: Stat[] }) {
  return (
    <dl
      aria-label={label}
      className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none"
    >
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col gap-1 bg-card p-4 sm:p-5">
          <dt className="text-sm text-muted-foreground">{stat.label}</dt>
          <dd className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{stat.value}</dd>
          {stat.note && <dd className="text-sm text-muted-foreground">{stat.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

export function StatsSkeleton() {
  return <Skeleton className="h-52 lg:h-28" />;
}
