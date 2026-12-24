import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type SubmitButtonProps = React.ComponentProps<typeof Button> & { isPending: boolean };

// Cannot be pressed twice while a request is running.
export function SubmitButton({ isPending, disabled, children, ...props }: SubmitButtonProps) {
  return (
    <Button type="submit" disabled={isPending || disabled} {...props}>
      {isPending && <Spinner />}
      {children}
    </Button>
  );
}
