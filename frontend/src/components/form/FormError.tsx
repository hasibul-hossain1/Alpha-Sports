import { TriangleAlertIcon } from "lucide-react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { toApiError } from "@/store/api";

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <Alert variant="destructive">
      <TriangleAlertIcon />
      <AlertTitle>{message}</AlertTitle>
    </Alert>
  );
}

// Puts the API's message above the form, and its field messages next to the fields. A message about something that has
// no field in this form goes above it too.
export function showApiError<Values extends FieldValues>(form: UseFormReturn<Values>, error: unknown): void {
  const { message, details } = toApiError(error);
  const problems = [message];
  for (const detail of details) {
    if (detail.field in form.getValues()) {
      form.setError(detail.field as Path<Values>, { message: detail.message });
    } else {
      problems.push(detail.message);
    }
  }
  form.setError("root", { message: problems.join(" ") });
}
