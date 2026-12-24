import { useLayoutEffect, useState } from "react";

// Next.js keeps a page mounted for a while after leaving it. A plain state would show the dialog again on return.
export function useDialogOpen() {
  const [isOpen, setOpen] = useState(false);
  useLayoutEffect(() => () => setOpen(false), []);
  return [isOpen, setOpen] as const;
}
