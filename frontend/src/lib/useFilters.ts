"use client";

import { useState } from "react";
import { useUrlParams } from "./useUrlParams";

// The filters of a list, kept in the page's address. An empty value means "no filter".
export function useFilters<Name extends string>(names: readonly Name[]) {
  const { params, setParams } = useUrlParams();
  const [clearCount, setClearCount] = useState(0);

  const values = Object.fromEntries(names.map((name) => [name, params.get(name) ?? ""])) as Record<Name, string>;
  // The API reads a missing filter as "everything", so empty ones are not sent.
  const query = Object.fromEntries(names.filter((name) => values[name]).map((name) => [name, values[name]]));

  return {
    values,
    query: { ...query, page: Number(params.get("page") ?? "1") } as Partial<Record<Name, string>> & { page: number },
    isFiltered: names.some((name) => name !== "sort" && values[name] !== ""),
    set: (changes: Partial<Record<Name, string>>) => setParams(changes as Record<string, string>),
    openPage: (page: number) => setParams({ page }),
    // The search box keeps its own text. Use this number as its key, so that clearing empties it too.
    clearCount,
    clear: () => {
      setParams(Object.fromEntries(names.map((name) => [name, null])));
      setClearCount(clearCount + 1);
    },
  };
}
