import { cn } from "@/lib/utils";

// The light and dark bands that a mower leaves.
export const stripes = {
  backgroundImage: "repeating-linear-gradient(90deg, rgb(0 0 0 / 0.07) 0 12.5%, transparent 12.5% 25%)",
};

// Grass with chalk lines. It stands for one session on the field, small in lists and large on its own page.
export function Pitch({ isFull = false, className, children }: {
  isFull?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const line = "pointer-events-none absolute border-chalk/40";
  // Text stands on these lines, so they are fainter.
  const innerLine = "pointer-events-none absolute border-chalk/20";
  return (
    <div className={cn("relative isolate overflow-hidden rounded-lg bg-turf text-chalk", className)} style={stripes}>
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <span className={cn(line, "inset-1.5 rounded-[3px] border", isFull && "inset-3 border-2 sm:inset-4")} />
        {isFull && (
          <>
            <span className={cn(innerLine, "inset-y-3 left-1/2 border-l-2 sm:inset-y-4")} />
            <span className={cn(innerLine, "top-1/2 left-1/2 aspect-square h-[46%] -translate-1/2 rounded-full border-2")} />
            <span className={cn(innerLine, "top-1/2 left-3 h-1/2 w-[11%] -translate-y-1/2 border-2 border-l-0 sm:left-4")} />
            <span className={cn(innerLine, "top-1/2 right-3 h-1/2 w-[11%] -translate-y-1/2 border-2 border-r-0 sm:right-4")} />
          </>
        )}
      </div>
      {children}
    </div>
  );
}
