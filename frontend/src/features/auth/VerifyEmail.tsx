"use client";

import { CircleCheckIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormError } from "@/components/form/FormError";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { toApiError } from "@/store/api";
import { useVerifyEmailMutation } from "./authApi";

export function VerifyEmail() {
  const token = useSearchParams().get("token");
  const [verify, { isLoading, isSuccess, error }] = useVerifyEmailMutation();

  if (!token) return <FormError message="This link is incomplete. Open the link from your email again." />;
  if (isSuccess) {
    return (
      <div className="flex flex-col items-start gap-5">
        <Alert role="status">
          <CircleCheckIcon />
          <AlertTitle>Your email is verified.</AlertTitle>
        </Alert>
        <Button asChild size="lg">
          <Link href="/book">Book a slot</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-5">
      {error && <FormError message={toApiError(error).message} />}
      <SubmitButton type="button" size="lg" isPending={isLoading} onClick={() => verify({ token })}>
        Verify email
      </SubmitButton>
    </div>
  );
}
