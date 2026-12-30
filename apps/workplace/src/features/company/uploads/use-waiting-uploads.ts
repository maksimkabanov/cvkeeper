import { useQuery } from "@tanstack/react-query";
import { uploadsQuery } from "./uploads-query";

/** How many uploaded files wait for a decision; 0 until it is known. The page of the uploads itself tells what is wrong. */
export function useWaitingUploads(): number {
  const { data } = useQuery(uploadsQuery);
  return data?.items.filter(({ status }) => status === "DONE").length ?? 0;
}
