import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ProfileAccess } from '../access/profile-access';
import { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { monthsCovered } from './experience';
import { skillPattern } from './patterns';
import { EntryRow, peopleQuery, PersonRow } from './people-query';
import {
  AskedLanguageDto,
  FoundLanguageDto,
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
    const finders = skills.map(({ name, years = 0 }) => ({
      find: skillFinder(name, now),
      least: years * 12,
    }));
    const findLanguage = language && languageFinder(language);
    const people = new Map<string, FoundPersonDto>();
    for (const row of rows) {
      const spoken = findLanguage?.(row.languages);
      if (findLanguage && !spoken) continue;
      const found = finders.map(({ find }) => find(row.entries ?? []));
      if (found.some(({ months }, i) => months < finders[i].least)) continue;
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
          profiles: [profile],
        });
      }
    }

    const items = [...people.values()];
    for (const { profiles } of items) profiles.sort(mostFitting);
    items.sort((a, b) => mostFitting(a.profiles[0], b.profiles[0]));
    return { items: items.slice(0, PEOPLE_MAX), total: items.length };
  }
}
