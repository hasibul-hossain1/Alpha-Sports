import { useId } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { FieldNote } from "./TextField";

type SelectFieldProps = React.ComponentProps<typeof NativeSelect> & { label: string; hint?: string; error?: string };

export function SelectField({ label, hint, error, ...select }: SelectFieldProps) {
  const id = useId();
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <NativeSelect
        id={id}
        className="w-full"
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-note`}
        {...select}
      />
      <FieldNote id={`${id}-note`} hint={hint} error={error} />
    </Field>
  );
}
