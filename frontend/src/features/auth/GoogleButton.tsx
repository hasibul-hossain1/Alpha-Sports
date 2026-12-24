"use client";

import Script from "next/script";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";

const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

type GoogleIdentity = {
  initialize(options: { client_id: string; callback: (response: { credential: string }) => void }): void;
  renderButton(container: HTMLElement, options: { theme: string; size: string; locale: string; width: number }): void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

export const isGoogleAvailable = Boolean(clientId);

// Google wants to be set up once per visit, but each page has a button of its own. The latest button gets the credential.
let isSetUp = false;
let onLatestButton: ((credential: string) => void) | undefined;

// Google draws the button itself and hands over a signed credential, which the API checks.
export function GoogleButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const scriptId = useId();
  const [isReady, setReady] = useState(false);
  const receive = useEffectEvent(onCredential);

  useEffect(() => {
    const google = window.google?.accounts.id;
    const place = container.current;
    if (!isReady || !google || !clientId || !place) return;
    onLatestButton = (credential) => receive(credential);
    if (!isSetUp) {
      google.initialize({ client_id: clientId, callback: ({ credential }) => onLatestButton?.(credential) });
      isSetUp = true;
    }

    // Google draws the button at a fixed width, so it is drawn again when the space changes, such as on turning a phone.
    let width = 0;
    const observer = new ResizeObserver(() => {
      if (place.clientWidth === width) return;
      width = place.clientWidth;
      google.renderButton(place, { theme: "outline", size: "large", locale: "en", width });
    });
    observer.observe(place);
    return () => observer.disconnect();
  }, [isReady]);

  if (!clientId) return null;
  return (
    <>
      {/* With an id of its own, a button that is built while the script is still loading also hears when it is there. */}
      <Script id={scriptId} src="https://accounts.google.com/gsi/client?hl=en" onLoad={() => setReady(true)} />
      {/* Google draws nothing wider than 400 pixels. The drawn button may not hold this space open when the page gets narrower. */}
      <div ref={container} className="h-10 w-full max-w-[400px] contain-inline-size" />
    </>
  );
}
