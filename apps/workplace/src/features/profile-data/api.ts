import { ApiError, OrganizationsService } from "@repo/api-client";

let personalOrg: Promise<string> | undefined;

/**
 * Id of the user's personal organization, where their profiles live.
 * Asked once per session; `forgetPersonalOrg` drops it on sign-out.
 */
export function personalOrgId(): Promise<string> {
  personalOrg ??= OrganizationsService.organizationsControllerFindMine()
    .then((orgs) => {
      const org = orgs.find((candidate) => candidate.type === "PERSONAL");
      if (!org) throw new Error("The user has no personal organization");
      return org.id;
    })
    .catch((error: unknown) => {
      personalOrg = undefined;
      throw error;
    });
  return personalOrg;
}

export function forgetPersonalOrg(): void {
  personalOrg = undefined;
}

/** HTTP status of a failed call, if it has one. */
export function statusOf(error: unknown): number | undefined {
  return error instanceof ApiError ? error.status : undefined;
}

/** Validation messages of a 400 answer, e.g. `content.work.0.url must be ...`. */
export function validationMessages(error: unknown): string[] {
  if (!(error instanceof ApiError) || error.status !== 400) return [];
  const message = (error.body as { message?: unknown } | undefined)?.message;
  if (Array.isArray(message)) return message.map(String);
  return typeof message === "string" ? [message] : [];
}

/** Saves text as a file in the browser's downloads. */
export function downloadText(fileName: string, text: string): void {
  downloadBlob(fileName, new Blob([text], { type: "application/json" }));
}

/** Saves a blob as a file in the browser's downloads. */
export function downloadBlob(fileName: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
