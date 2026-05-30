"use client";

import { type PropsWithChildren, useRef } from "react";
import { Provider } from "react-redux";

import { makeStore, type AppStore } from "~/lib/store";

export function Providers({ children }: PropsWithChildren) {
  const storeRef = useRef<AppStore | null>(null);
  storeRef.current ??= makeStore();

  return <Provider store={storeRef.current}>{children}</Provider>;
}
