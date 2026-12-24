"use client";

import Script from "next/script";
import { useEffect, useEffectEvent, useRef, useState } from "react";

const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

type GoogleIdentity = {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
  renderButton(container: HTMLElement, options: { theme: string; size: string; width: number }): void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

export const isGoogleAvailable = Boolean(clientId);

// Google draws the button itself and hands over a signed credential, which the API checks.
export function GoogleButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const [isReady, setReady] = useState(false);
  const receive = useEffectEvent(onCredential);

  useEffect(() => {
    const google = window.google?.accounts.id;
    if (!isReady || !google || !clientId || !container.current) return;
    google.initialize({ client_id: clientId, callback: ({ credential }) => receive(credential) });
    google.renderButton(container.current, { theme: "outline", size: "large", width: 320 });
  }, [isReady]);

  if (!clientId) return null;
  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" onReady={() => setReady(true)} />
      <div ref={container} className="min-h-10" />
    </>
  );
}
