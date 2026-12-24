"use client";

import { toast } from "sonner";
import { SubmitButton } from "@/components/form/SubmitButton";
import { PageHeader } from "@/components/PageHeader";
import { Line, Panel } from "@/components/Panel";
import { toApiError } from "@/store/api";
import { useLinkGoogleMutation, useResendVerificationMutation } from "./authApi";
import { GoogleButton, isGoogleAvailable } from "./GoogleButton";
import { useUser } from "./UserContext";

export function Profile() {
  const user = useUser();
  const [resend, { isLoading, isSuccess }] = useResendVerificationMutation();
  const [linkGoogle] = useLinkGoogleMutation();

  const sendLink = async () => {
    try {
      await resend().unwrap();
      toast.success("Link sent. Check your email.");
    } catch (error) {
      toast.error(toApiError(error).message);
    }
  };

  const connect = async (credential: string) => {
    try {
      await linkGoogle({ credential }).unwrap();
      toast.success("Google connected. You can sign in with it next time.");
    } catch (error) {
      toast.error(toApiError(error).message);
    }
  };

  return (
    <>
      <PageHeader title="Profile" />
      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <Panel title="Your details">
          <dl className="flex flex-col gap-3 text-sm">
            <Line term="Name">{user.name}</Line>
            <Line term="Email">
              <span className="break-all">{user.email}</span>
            </Line>
            <Line term="Mobile number">{user.mobileNumber}</Line>
            <Line term="Role">{user.role}</Line>
          </dl>
        </Panel>
        <Panel title="Email">
          {user.emailVerifiedAt ? (
            <p className="text-sm">Your email is verified.</p>
          ) : (
            <>
              <p className="text-sm">
                Your email is not verified yet. Open the link in the email from Alpha Sports, or get a new one.
              </p>
              <SubmitButton
                type="button"
                variant="outline"
                className="w-fit"
                isPending={isLoading}
                disabled={isSuccess}
                onClick={sendLink}
              >
                Send a new link
              </SubmitButton>
            </>
          )}
        </Panel>
        {isGoogleAvailable && (
          <Panel title="Google">
            <p className="text-sm">Connect a Google account with the same email to sign in with one press.</p>
            <GoogleButton onCredential={connect} />
          </Panel>
        )}
      </div>
    </>
  );
}
