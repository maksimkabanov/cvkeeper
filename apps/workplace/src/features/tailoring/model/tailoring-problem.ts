import { ApiError, type TailoringService } from "@repo/api-client";

export type TailoringStatus = Awaited<ReturnType<typeof TailoringService.tailoringControllerStatus>>;
/** What is left of the limit, without the job of a profile. */
export type TailoringAllowance = Omit<TailoringStatus, "job">;
export type TailoringJob = NonNullable<TailoringStatus["job"]>;

/** Why there are no edits: the key of a message under `tailor.problems`, and when to come back. */
export type TailoringProblem = {
  key: "NOT_A_VACANCY" | "TOO_LONG" | "REFUSED" | "limit" | "attempts" | "companyLimit" | "serviceLimit" | "running" | "failed";
  availableAt?: Date;
};

const TEXT_PROBLEMS = ["NOT_A_VACANCY", "TOO_LONG", "REFUSED"] as const;
const LIMITS = { aiActions: "limit", aiAttempts: "attempts" } as const;

type Body = { code?: unknown; metric?: unknown; availableAt?: unknown; ofCompany?: unknown };

const at = ({ availableAt }: Body) =>
  typeof availableAt === "string" ? { availableAt: new Date(availableAt) } : undefined;

/** Why a job of the queue gave no edits. */
export const jobProblemOf = (job: Pick<TailoringJob, "problem">): TailoringProblem => ({
  key: TEXT_PROBLEMS.find((problem) => problem === job.problem) ?? "failed",
});

/** Which limit refuses a vacancy. The messages name a time, so without one it is only a failure. */
export function limitProblemOf(refusal: Body): TailoringProblem {
  // What an employee has left is their own, so another reason is named
  const key = refusal.ofCompany === true ? "companyLimit" : LIMITS[refusal.metric as keyof typeof LIMITS];
  const time = at(refusal);
  return key && time ? { key, ...time } : { key: "failed" };
}

/** Why a vacancy was refused at once. */
export function tailoringProblemOf(error: unknown): TailoringProblem {
  if (!(error instanceof ApiError)) return { key: "failed" };
  const body = (error.body ?? {}) as Body;
  if (error.status === 403 && body.code === "LIMIT_REACHED") return limitProblemOf(body);
  if (error.status === 409 && (body.code === "TAILORING_RUNNING" || body.code === "PICK_RUNNING")) return { key: "running" };
  const time = at(body);
  if (error.status === 503 && body.code === "SERVICE_LIMIT_REACHED" && time) {
    return { key: "serviceLimit", ...time };
  }
  return { key: "failed" };
}
