"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type SubmitButtonProps = React.ComponentProps<typeof Button> & { isPending: boolean };

const neverChanges = () => () => {};

// Cannot be pressed twice while a request is running. It also waits until the page's scripts are ready: before that,
// the browser would send the form by itself and put what was typed into the address.
export function SubmitButton({ isPending, disabled, children, ...props }: SubmitButtonProps) {
  const isReady = useSyncExternalStore(neverChanges, () => true, () => false);
  return (
    <Button
      type="submit"
      disabled={!isReady || isPending || disabled}
      style={isReady ? undefined : { opacity: 1 }} // looks the same from the start, so it does not blink
      {...props}
    >
      {isPending && <Spinner />}
      {children}
    </Button>
  );
}
