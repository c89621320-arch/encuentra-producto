"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Al volver a la pestaña, trae precios y existencias actuales. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);
  return null;
}
