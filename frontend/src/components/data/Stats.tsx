import { Skeleton } from "@/components/ui/skeleton";

type Stat = { label: string; value: React.ReactNode };

// A row of figures that share one frame, like a scoreboard.
export function Stats({ label, stats }: { label: string; stats: Stat[] }) {
  return (
    <section aria-label={label}>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col gap-1 bg-card p-4 last:odd:col-span-2 sm:p-5 lg:last:odd:col-span-1">
            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
            <dd className="text-2xl font-semibold tracking-tight sm:text-3xl">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function StatsSkeleton() {
  return <Skeleton className="h-52 lg:h-28" />;
}
