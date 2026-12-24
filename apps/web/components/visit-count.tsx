"use client";

import { useEffect } from "react";
import { countVisit } from "@repo/api-client/site-counts";

/** Shows nothing. In the browser, as a page kept by a cache reaches no server of ours. */
export function VisitCount() {
  useEffect(countVisit, []);
  return null;
}
