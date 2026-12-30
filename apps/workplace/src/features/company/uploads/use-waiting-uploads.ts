import { useWaitingResults } from "../../waiting-results/waiting-results-context";

/** How many uploaded files wait for a decision; 0 until it is known. */
export const useWaitingUploads = (): number => useWaitingResults().results?.uploads?.ready ?? 0;
