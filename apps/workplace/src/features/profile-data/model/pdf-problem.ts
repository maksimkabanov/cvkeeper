import { ApiError } from "@repo/api-client";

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
    | "failed";
  /** When the next file may be read. */
  availableAt?: Date;
  limit?: number;
};

const FILE_PROBLEMS = ["NOT_A_PDF", "UNREADABLE", "TOO_LONG", "NOT_A_RESUME"] as const;

const LIMITS = { parses: "limit", parseAttempts: "attempts", profiles: "profiles" } as const;

export function pdfProblemOf(error: unknown): PdfProblem {
  if (!(error instanceof ApiError)) return { key: "failed" };
  const body = (error.body ?? {}) as {
    code?: unknown;
    metric?: unknown;
    limit?: unknown;
    availableAt?: unknown;
  };
  if (error.status === 413) return { key: "tooLarge" };
  if (error.status === 422) {
    return { key: FILE_PROBLEMS.find((problem) => problem === body.code) ?? "failed" };
  }
  if (error.status === 403 && body.code === "LIMIT_REACHED") {
    const key = LIMITS[body.metric as keyof typeof LIMITS];
    if (!key) return { key: "failed" };
    return {
      key,
      ...(typeof body.limit === "number" && { limit: body.limit }),
      ...(typeof body.availableAt === "string" && { availableAt: new Date(body.availableAt) }),
    };
  }
  return { key: "failed" };
}
