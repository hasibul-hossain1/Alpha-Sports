"use client";

import { Fragment, useEffect, useState } from "react";

// Next.js keeps a page in memory, hidden, after the visitor has left it. A new key makes React build the forms again,
// so a password never waits there for the next person at the computer.
export function ForgetOnLeave({ children }: { children: React.ReactNode }) {
  const [visit, setVisit] = useState(0);
  useEffect(() => () => setVisit((count) => count + 1), []);
  return <Fragment key={visit}>{children}</Fragment>;
}
