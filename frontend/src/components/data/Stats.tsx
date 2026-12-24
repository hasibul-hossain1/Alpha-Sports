import { Skeleton } from "@/components/ui/skeleton";

type Stat = { label: string; value: React.ReactNode };

// Figures that share one frame, like a scoreboard. They stand in one row when the page has room for the largest amounts.
export function Stats({ label, stats }: { label: string; stats: Stat[] }) {
  return (
    <section aria-label={label} className="@container">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border @4xl:auto-cols-fr @4xl:grid-flow-col @4xl:grid-cols-none">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col gap-1 bg-card p-4 last:odd:col-span-2 @lg:p-5 @4xl:last:odd:col-span-1">
            <dt className="text-sm text-muted-foreground">{stat.label}</dt>
            <dd className="text-2xl font-semibold tracking-tight @lg:text-3xl @4xl:text-2xl @5xl:text-3xl">{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function StatsSkeleton() {
  return <Skeleton className="h-52 xl:h-28" />;
}
