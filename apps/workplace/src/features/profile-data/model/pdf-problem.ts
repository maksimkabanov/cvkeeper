import { ApiError, type ResumeImportService } from "@repo/api-client";

export type PdfImportStatus = Awaited<
  ReturnType<typeof ResumeImportService.resumeImportControllerStatus>
>;

/** The user's last reading on the server. */
export type PdfJob = NonNullable<PdfImportStatus["job"]>;

/** Why a PDF was not read: the key of a message under `profiles.pdf.problems`, and its values. */
export type PdfProblem = {
  key:
    | "NOT_A_PDF"
    | "UNREADABLE"
    | "TOO_LONG"
    | "NOT_A_RESUME"
    | "tooLarge"
    | "limit"
    | "attempts"
    | "profiles"
    | "busy"
    | "serviceLimit"
    | "failed";
  /** When the next file may be read. */
  availableAt?: Date;
  limit?: number;
};

const FILE_PROBLEMS = ["NOT_A_PDF", "UNREADABLE", "TOO_LONG", "NOT_A_RESUME"] as const;

const LIMITS = { parses: "limit", parseAttempts: "attempts", profiles: "profiles" } as const;

/** The file still waits or is being read: ask for the status again. */
export const isActive = (job: PdfJob | undefined) =>
  job?.status === "QUEUED" || job?.status === "RUNNING";

/** Why a queued file was not read. */
export const jobProblemOf = (job: PdfJob): PdfProblem => ({
  key: FILE_PROBLEMS.find((problem) => problem === job.problem) ?? "failed",
});

/** Which limit refuses a file. */
export function limitProblemOf(refusal: {
  metric?: unknown;
  limit?: unknown;
  availableAt?: unknown;
}): PdfProblem {
  const key = LIMITS[refusal.metric as keyof typeof LIMITS];
  if (!key) return { key: "failed" };
  return {
    key,
    ...(typeof refusal.limit === "number" && { limit: refusal.limit }),
    ...(typeof refusal.availableAt === "string" && {
      availableAt: new Date(refusal.availableAt),
    }),
  };
}

/** Why a file was refused at once. */
export function pdfProblemOf(error: unknown): PdfProblem {
  if (!(error instanceof ApiError)) return { key: "failed" };
  const body = (error.body ?? {}) as {
    code?: unknown;
    metric?: unknown;
    limit?: unknown;
    availableAt?: unknown;
  };
  if (error.status === 503) {
    // Every user's files of the day are read: not something to retry in minutes
    return body.code === "SERVICE_LIMIT_REACHED" && typeof body.availableAt === "string"
      ? { key: "serviceLimit", availableAt: new Date(body.availableAt) }
      : { key: "busy" };
  }
  if (error.status === 413) return { key: "tooLarge" };
  if (error.status === 422) {
    return { key: FILE_PROBLEMS.find((problem) => problem === body.code) ?? "failed" };
  }
  if (error.status === 403 && body.code === "LIMIT_REACHED") {
    return limitProblemOf(body);
  }
  return { key: "failed" };
}
