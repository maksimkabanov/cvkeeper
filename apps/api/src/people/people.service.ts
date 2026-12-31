import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ProfileAccess } from '../access/profile-access';
import { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { monthsCovered } from './experience';
import { skillKey, skillPattern } from './patterns';
import { EntryRow, peopleQuery, PersonRow } from './people-query';
import {
  AskedLanguageDto,
  AskedSkillDto,
  FoundLanguageDto,
  FoundLevelDto,
  FoundPersonDto,
  FoundProfileDto,
  FoundSkillDto,
  PEOPLE_MAX,
  PeopleFoundDto,
  PeopleSearchDto,
} from './people.dto';
import { languageMatcher, levelOf, reaches } from './spoken-languages';

/** Finds a skill in the entries of a profile and counts the time in them. */
function skillFinder(name: string, now: Date) {
  const pattern = new RegExp(skillPattern(name), 'i');
  const names = ({ keywords }: EntryRow) =>
    Array.isArray(keywords) &&
    keywords.some((word) => typeof word === 'string' && pattern.test(word));
  return (all: EntryRow[]): FoundSkillDto => {
    const entries = all
      .filter(names)
      .map(({ section, name, position, startDate, endDate }) => ({
        section,
        name,
        position,
        startDate,
        endDate,
      }));
    return { name, months: monthsCovered(entries, now), entries };
  };
}

/** Finds a language of a profile that is good enough. */
function languageFinder({ name, level }: AskedLanguageDto) {
  const isAsked = languageMatcher(name);
  return (languages: unknown): FoundLanguageDto | undefined => {
    if (!Array.isArray(languages)) return undefined;
    return (languages as Partial<FoundLanguageDto>[])
      .map(({ language, fluency }) => ({
        language: language ?? '',
        fluency: fluency || null,
      }))
      .find(
        ({ language, fluency }) =>
          isAsked(language) &&
          (!level || reaches(levelOf(fluency ?? ''), level)),
      );
  };
}

type Rated = { key: string; name: string; level: number | null };

/** The level of a skill as it is asked for: "Java" is also in "Java 17", but a level of its own comes first. */
function levelFinder({ name }: AskedSkillDto) {
  const key = skillKey(name);
  const pattern = new RegExp(skillPattern(name), 'i');
  return (rated: Rated[]): FoundLevelDto => {
    const own = rated.filter((skill) => skill.key === key);
    const found =
      own.length > 0 ? own : rated.filter((skill) => pattern.test(skill.name));
    const levels = found.flatMap(({ level }) => level ?? []);
    return { name, level: levels.length > 0 ? Math.max(...levels) : null };
  };
}

const monthsOf = ({ skills }: FoundProfileDto) =>
  skills.reduce((sum, { months }) => sum + months, 0);

const mostFitting = (a: FoundProfileDto, b: FoundProfileDto) =>
  monthsOf(b) - monthsOf(a) ||
  b.updatedAt.getTime() - a.updatedAt.getTime() ||
  (a.id < b.id ? -1 : 1);

/** Finds people of a company for a project. Only its managers come here. */
@Injectable()
export class PeopleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProfileAccess,
  ) {}

  async search(userId: string, dto: PeopleSearchDto): Promise<PeopleFoundDto> {
    const { skills = [], title, language, text } = dto;
    if (skills.length === 0 && !title && !language && !text) {
      throw new BadRequestException('Nothing is asked for');
    }
    const scope = await this.access.editable(userId);
    if (!('organizationId' in scope)) {
      throw new ForbiddenException(
        'Only managers of a company look for people',
      );
    }
    const rows = await this.prisma.$queryRaw<PersonRow[]>(
      peopleQuery(Prisma.sql`"organizationId" = ${scope.organizationId}`, dto),
    );

    const now = new Date();
    const finders = skills.map(({ name }) => skillFinder(name, now));
    const findLanguage = language && languageFinder(language);
    const people = new Map<string, FoundPersonDto>();
    for (const row of rows) {
      const spoken = findLanguage?.(row.languages);
      if (findLanguage && !spoken) continue;
      const found = finders.map((find) => find(row.entries ?? []));
      const { id, title, project, name, label, updatedAt } = row;
      const profile = {
        id,
        title,
        project,
        name,
        label,
        updatedAt,
        skills: found,
        language: spoken ?? null,
      };
      const { employeeId, employeeName } = row;
      // A profile nobody is chosen for may be of anybody
      const key = employeeId ? `employee ${employeeId}` : `profile ${id}`;
      const person = people.get(key);
      if (person) person.profiles.push(profile);
      else {
        people.set(key, {
          employee:
            employeeId && employeeName
              ? { id: employeeId, fullName: employeeName }
              : null,
          levels: [],
          profiles: [profile],
        });
      }
    }

    const found = [...people.values()];
    await this.addLevels(found, skills);
    for (const { profiles } of found) profiles.sort(mostFitting);
    found.sort((a, b) => mostFitting(a.profiles[0], b.profiles[0]));
    /** Whether the level of every skill is enough; undefined when one is not set. */
    const fits = ({ levels }: FoundPersonDto): boolean | undefined => {
      const asked = skills.flatMap(({ level: least }, index) =>
        least ? [{ least, level: levels[index].level }] : [],
      );
      if (asked.some(({ least, level }) => level !== null && level < least)) {
        return false;
      }
      return asked.some(({ level }) => level === null) ? undefined : true;
    };
    const items = found.filter((person) => fits(person) === true);
    const withoutLevel = found.filter((person) => fits(person) === undefined);
    return {
      items: items.slice(0, PEOPLE_MAX),
      total: items.length,
      withoutLevel: withoutLevel.slice(0, PEOPLE_MAX),
      withoutLevelTotal: withoutLevel.length,
    };
  }

  private async addLevels(
    people: FoundPersonDto[],
    skills: AskedSkillDto[],
  ): Promise<void> {
    if (skills.length === 0) return;
    const employees = await this.prisma.employee.findMany({
      where: {
        id: { in: people.flatMap(({ employee }) => employee?.id ?? []) },
      },
      select: {
        id: true,
        skills: { select: { key: true, name: true, level: true } },
      },
    });
    const rated = new Map(employees.map(({ id, skills }) => [id, skills]));
    const finders = skills.map(levelFinder);
    for (const person of people) {
      const own = rated.get(person.employee?.id ?? '') ?? [];
      person.levels = finders.map((find) => find(own));
    }
  }
}
