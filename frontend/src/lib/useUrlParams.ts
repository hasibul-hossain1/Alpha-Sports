"use client";

import { useSearchParams } from "next/navigation";

type Changes = Record<string, string | number | null>;

// Keeps a page's filters in its address, so a reload or a shared link shows the same thing.
export function useUrlParams() {
  const params = useSearchParams();

  const setParams = (changes: Changes) => {
    const next = new URLSearchParams(window.location.search);
    // A new filter starts from the first page.
    if (!("page" in changes)) next.delete("page");
    for (const [name, value] of Object.entries(changes)) {
      if (value === null || value === "") next.delete(name);
      else next.set(name, String(value));
    }
    const query = next.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  };

  return { params, setParams };
}
