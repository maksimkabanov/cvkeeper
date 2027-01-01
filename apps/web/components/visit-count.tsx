"use client";

import { useEffect } from "react";
import { loadCloudflareAnalytics } from "../lib/cloudflare-analytics";

/** Counts the visit and shows nothing. */
export function VisitCount() {
  useEffect(loadCloudflareAnalytics, []);
  return null;
}
