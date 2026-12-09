"use client";

import { useEffect, useRef, useState } from "react";
import { readStore, writeStore } from "@/lib/storage";

export function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readStore(key, initial));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    writeStore(key, value);
  }, [key, value]);

  return [value, setValue] as const;
}
