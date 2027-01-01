import { headers } from "next/headers";
import type { SharedResumesService } from "@repo/api-client";
import { reportError } from "@repo/error-reporting/reports";

type SharedPreview = Awaited<
  ReturnType<typeof SharedResumesService.sharedResumesControllerPreview>
>;

/** Carries what `sharedKeyOf` makes of the address from `proxy.ts` to the page. */
export const SHARED_CODE_HEADER = "x-shared-resume";

/** What `api` makes codes of, or the name of a link; anything else is not worth a request. */
const CODE = /^(?:[\w-]{22}|[a-z\d-]+~[a-z\d-]+)$/i;

/** The reader waits for it too, and the page works without it. */
const TIMEOUT_MS = 2_000;

/** Read on each request: the image is built without it. Empty in local development, where the gateway answers. */
const apiUrl = () =>
  process.env.API_INTERNAL_URL?.trim().replace(/\/+$/, "") ||
  "http://localhost:8000";

/** What the preview of the opened link may say of its resume; nothing when not everyone may open it. */
export async function readSharedPreview(): Promise<SharedPreview | undefined> {
  const request = await headers();
  const code = request.get(SHARED_CODE_HEADER) ?? "";
  if (!CODE.test(code)) return undefined;
  try {
    const response = await fetch(
      `${apiUrl()}/api/shared-resumes/${code}/preview`,
      {
        cache: "no-store",
        // `api` limits readers by address and would take all of them for this server
        headers: { "X-Forwarded-For": request.get("x-forwarded-for") ?? "" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (response.ok) return (await response.json()) as SharedPreview;
    await response.body?.cancel();
    if (response.status >= 500) {
      console.error(`Link preview: api answered ${response.status}`);
    }
  } catch (error) {
    // Without the address: whoever has the code can open the resume
    console.error("Link preview:", error instanceof Error ? error.message : "");
    reportError(error, { operation: "link-preview" });
  }
  return undefined;
}
