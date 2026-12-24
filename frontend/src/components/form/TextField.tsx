import { useId } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TextFieldProps = React.ComponentProps<typeof Input> & { label: string; hint?: string; error?: string };

// A labelled input. React Hook Form's register() fills in the name, the ref, and the event handlers.
export function TextField({ label, hint, error, ...input }: TextFieldProps) {
  const id = useId();
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} aria-invalid={Boolean(error)} aria-describedby={`${id}-note`} {...input} />
      <FieldNote id={`${id}-note`} hint={hint} error={error} />
    </Field>
  );
}

// The line below an input: the problem when there is one, and otherwise the hint.
export function FieldNote({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  if (error) return <FieldError id={id}>{error}</FieldError>;
  return hint ? <FieldDescription id={id}>{hint}</FieldDescription> : null;
}
