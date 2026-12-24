"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useDialogOpen } from "@/lib/useDialogOpen";

type FormDialogProps = {
  // The button that opens the form.
  trigger: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  // The form mounts when the dialog opens, so it always starts fresh.
  children: (close: () => void) => React.ReactNode;
};

export function FormDialog({ trigger, title, description, children }: FormDialogProps) {
  const [isOpen, setOpen] = useDialogOpen();
  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-5 sm:max-w-md"
        {...(description ? {} : { "aria-describedby": undefined })}
      >
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}
