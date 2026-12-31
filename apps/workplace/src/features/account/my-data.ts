import { EmployeeSkillsService, ExperienceService, MyDataService, SkillsService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import { cleanResume } from "../profile-data/model/document";

/** The api takes 300 requests a minute from a user, and the pages open meanwhile need some of them. */
const FAST_REQUESTS = 100;
const PAUSE_MS = 400;

/** A long download outlives a short failure of the network or of the api: it is tried again after these times. */
const TRY_AGAIN_MS = [1_000, 5_000, 20_000];

/** Another try may get an answer. */
const mayPass = (error: unknown) => {
  const status = statusOf(error);
  return status === undefined || status === 429 || status >= 500;
};

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** Everything the account keeps in its profiles, history and vacancies, as one document a program can read. */
export async function collectMyData(account: { name: string; email: string }, now = new Date()) {
  let requests = 0;
  const paced = async <T>(request: () => PromiseLike<T>): Promise<T> => {
    for (let failures = 0; ; failures++) {
      if (requests++ >= FAST_REQUESTS) await wait(PAUSE_MS);
      try {
        return await request();
      } catch (error) {
        const pause = TRY_AGAIN_MS[failures];
        if (pause === undefined || !mayPass(error)) throw error;
        await wait(pause);
      }
    }
  };
  const all = async <T>(page: (cursor?: string) => PromiseLike<{ items: T[]; nextCursor: string | null }>) => {
    const found: T[] = [];
    let cursor: string | undefined;
    do {
      const { items, nextCursor } = await paced(() => page(cursor));
      found.push(...items);
      cursor = nextCursor ?? undefined;
    } while (cursor);
    return found;
  };
  /** The document under the name it has in the file. */
  const withResume = <T extends { content: unknown }>({ content, ...rest }: T) => ({ ...rest, resume: cleanResume(content) });

  const profiles = (await all((cursor) => MyDataService.myDataControllerProfiles(cursor))).map(withResume);
  const offeredProfiles = (await all((cursor) => MyDataService.myDataControllerOfferedProfiles(cursor))).map(withResume);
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

  // Of an employee; nobody else has them, and they are not there while companies are off
  const own = list
    ? undefined
    : await paced(() => EmployeeSkillsService.employeeSkillsControllerFindOwn()).catch((error: unknown) => {
        if (![403, 404].includes(statusOf(error) ?? 0)) throw error;
        return undefined;
      });
  const employeeSkills = own?.skills
    .filter(({ level, proposedLevel }) => level !== null || proposedLevel !== null)
    .map(({ name, level, proposedLevel }) => ({ name, level, proposedLevel }));

  const { content: experience } = await paced(() => ExperienceService.experienceControllerFind());

  const vacancies = await all((cursor) => MyDataService.myDataControllerVacancies(cursor));
  return {
    account: { name: account.name, email: account.email },
    exportedAt: now.toISOString(),
    profiles,
    ...(Object.keys(experience).length > 0 && { experience }),
    ...(skills && skills.length > 0 && { skills }),
    ...(employeeSkills && employeeSkills.length > 0 && { employeeSkills }),
    ...(offeredProfiles.length > 0 && { offeredProfiles }),
    ...(vacancies.length > 0 && { vacancies }),
  };
}
