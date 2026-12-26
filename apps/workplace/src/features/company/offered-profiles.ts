import { type CompanyService, ProfileDraftsService } from "@repo/api-client";
import type { JsonResume, ProfileData } from "../profile-data/model/types";

export type OfferedProfile = Awaited<ReturnType<typeof ProfileDraftsService.profileDraftsControllerFind>>;
export type OfferedList = Awaited<ReturnType<typeof ProfileDraftsService.profileDraftsControllerList>>;
type Role = NonNullable<Awaited<ReturnType<typeof CompanyService.companiesControllerStatus>>["company"]>["role"];

export const offeredPath = (id: string) => `/profiles/offered/${encodeURIComponent(id)}`;
export const offeredReviewPath = (id: string) => `${offeredPath(id)}/review`;

/** Where one goes on with it. A manager also sees those they started themselves before they were one. */
export const pathOfOffered = ({ id, status }: Pick<OfferedProfile, "id" | "status">, role: Role | undefined) =>
  role && status === "PENDING" ? offeredReviewPath(id) : offeredPath(id);

/** One in the shape the editor works with; whose it is does not change there. */
export const recordOf = (offered: OfferedProfile) =>
  ({ ...offered, employeeId: null, content: offered.content }) as unknown as ProfileData;

export async function saveOffered(
  id: string,
  { title, project, content }: { title: string; project: string; content: JsonResume },
  updatedAt: string,
): Promise<OfferedProfile> {
  return ProfileDraftsService.profileDraftsControllerUpdate(id, { title, project, content, updatedAt });
}
