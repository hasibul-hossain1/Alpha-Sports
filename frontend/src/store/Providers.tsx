"use client";

import { setupListeners } from "@reduxjs/toolkit/query";
import { useEffect, useState } from "react";
import { Provider } from "react-redux";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createStore } from "./store";

export function Providers({ children }: { children: React.ReactNode }) {
  const [store] = useState(createStore);

  // Lets queries refresh when the visitor comes back to the tab.
  useEffect(() => setupListeners(store.dispatch), [store]);

  return (
    <Provider store={store}>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster position="top-center" />
    </Provider>
  );
}
