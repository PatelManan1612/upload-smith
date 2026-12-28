"use client";

import { useEffect } from "react";

export default function ReloadHome() {
  useEffect(() => {
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const freshLoad = navigation?.type === "reload" || navigation?.type === "navigate";
    const hasExtraUrl = window.location.pathname !== "/" || window.location.search || window.location.hash;
    if (freshLoad && hasExtraUrl) {
      window.location.replace("/");
    }
  }, []);

  return null;
}
