import { TriangleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { toApiError } from "@/store/api";

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { message, details } = toApiError(error);
  return (
    <Empty role="alert" className="border border-solid bg-card py-10">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TriangleAlertIcon />
        </EmptyMedia>
        <EmptyTitle className="text-base">This could not be loaded</EmptyTitle>
        {/* For a wrong filter, the details say what to change. */}
        <EmptyDescription>
          {details.length > 0 ? details.map((detail) => detail.message).join(" ") : message}
        </EmptyDescription>
      </EmptyHeader>
      {onRetry && (
        <EmptyContent>
          <Button variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </EmptyContent>
      )}
    </Empty>
  );
}
