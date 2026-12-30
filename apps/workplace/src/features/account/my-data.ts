import { ExperienceService, ProfileDataService, ProfileDraftsService, SkillsService, VacanciesService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import { cleanResume } from "../profile-data/model/document";

/** The api takes 300 requests a minute from a user, and the pages open meanwhile need some of them. */
const FAST_REQUESTS = 100;
const PAUSE_MS = 400;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** Everything the account keeps in its profiles, history and vacancies, as one document a program can read. */
export async function collectMyData(account: { name: string; email: string }, now = new Date()) {
  let requests = 0;
  const paced = async <T>(request: () => PromiseLike<T>): Promise<T> => {
    if (requests++ >= FAST_REQUESTS) await wait(PAUSE_MS);
    return request();
  };

  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await paced(() => ProfileDataService.profileDataControllerFindPage(undefined, cursor));
    ids.push(...page.items.map(({ id }) => id));
    cursor = page.nextCursor ?? undefined;
  } while (cursor);

  const profiles = [];
  // A profile edited meanwhile moves in the list and may come twice
  for (const id of new Set(ids)) {
    try {
      const record = await paced(() => ProfileDataService.profileDataControllerFindOne(id));
      const { title, project, createdAt, updatedAt, content } = record;
      profiles.push({ title, project, createdAt, updatedAt, resume: cleanResume(content) });
    } catch (error) {
      // Deleted since the list was read
      if (statusOf(error) !== 404) throw error;
    }
  }

  const offeredProfiles = [];
  // A 404 is of who has no such thing: companies are off, or it was decided on since the list was read
  const known = <T>(request: () => PromiseLike<T>) =>
    paced(request).catch((error: unknown) => {
      if (statusOf(error) !== 404) throw error;
      return undefined;
    });
  const offeredIds = new Set<string>();
  do {
    const page = await known(() => ProfileDraftsService.profileDraftsControllerList(undefined, cursor));
    for (const { id } of page?.items ?? []) offeredIds.add(id);
    cursor = page?.nextCursor ?? undefined;
  } while (cursor);
  for (const id of offeredIds) {
    const record = await known(() => ProfileDraftsService.profileDraftsControllerFind(id));
    if (!record) continue;
    const { title, project, comment, updatedAt, content } = record;
    offeredProfiles.push({ title, project, comment, updatedAt, resume: cleanResume(content) });
  }
  // A 403 is of an account of a company, which has no list
  const list = await paced(() => SkillsService.skillsControllerFind()).catch((error: unknown) => {
    if (statusOf(error) !== 403) throw error;
    return undefined;
  });
  const skills = list?.skills.map(({ id, name, level }) => ({
    name,
    level,
    groups: list.groups.filter(({ skillIds }) => skillIds.includes(id)).map((group) => group.name),
  }));

  const { content: experience } = await paced(() => ExperienceService.experienceControllerFind());

  const vacancyIds = new Set<string>();
  cursor = undefined;
  do {
    const page = await paced(() => VacanciesService.vacanciesControllerPage(undefined, cursor));
    for (const { id } of page.items) vacancyIds.add(id);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  const vacancies = [];
  for (const id of vacancyIds) {
    const record = await known(() => VacanciesService.vacanciesControllerOne(id));
    if (!record) continue;
    const { title, company, text, createdAt } = record;
    vacancies.push({ title, company, text, createdAt });
  }
  return {
    account: { name: account.name, email: account.email },
    exportedAt: now.toISOString(),
    profiles,
    ...(Object.keys(experience).length > 0 && { experience }),
    ...(skills && skills.length > 0 && { skills }),
    ...(offeredProfiles.length > 0 && { offeredProfiles }),
    ...(vacancies.length > 0 && { vacancies }),
  };
}
