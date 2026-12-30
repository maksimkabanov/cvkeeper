import { queryOptions } from "@tanstack/react-query";
import { ResumeUploadsService } from "@repo/api-client";
import type { UploadList } from "./decisions";

/** The files of the company that are being read or wait for a decision. */
export const uploadsQuery = queryOptions({
  queryKey: ["company", "uploads"],
  queryFn: (): Promise<UploadList> => ResumeUploadsService.uploadsControllerList(),
});
