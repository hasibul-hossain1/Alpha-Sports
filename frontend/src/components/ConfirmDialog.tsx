"use client";

import { useLayoutEffect, useState } from "react";
import { FormError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toApiError } from "@/store/api";

type ConfirmDialogProps = {
  // The button that opens the question.
  trigger: React.ReactNode;
  title: string;
  description: React.ReactNode;
  // What the confirming button says and does. An error stays in the dialog.
  action: string;
  onConfirm: () => Promise<unknown>;
  isDestructive?: boolean;
  children?: React.ReactNode;
};

export function ConfirmDialog(props: ConfirmDialogProps) {
  const { trigger, title, description, action, onConfirm, isDestructive = false, children } = props;
  const [isOpen, setOpen] = useState(false);
  const [isPending, setPending] = useState(false);
  const [problem, setProblem] = useState<string>();

  // Next.js keeps a page mounted for a while after leaving it. Without this the dialog would still be open on return.
  useLayoutEffect(() => () => setOpen(false), []);

  const confirm = async () => {
    setPending(true);
    setProblem(undefined);
    try {
      await onConfirm();
      setOpen(false);
    } catch (error) {
      setProblem(toApiError(error).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <FormError message={problem} />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Go back</AlertDialogCancel>
          <SubmitButton
            type="button"
            variant={isDestructive ? "destructive" : "default"}
            isPending={isPending}
            onClick={confirm}
          >
            {action}
          </SubmitButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
