import { Injectable } from '@nestjs/common';
import { managedBy } from '../access/membership';
import { PrismaService } from '../prisma.service';
import {
  commonSkills,
  type Known,
  skillReader,
  withoutRepeats,
} from './comparison';
import {
  COMMON_SKILLS,
  type ComparePeopleDto,
  type ComparisonDto,
} from './comparison.dto';
import { employeeProfilesQuery, type EmployeeProfileRow } from './people-query';

/** Technologies offered beside those compared. */
const OTHERS_MAX = 20;

/** Compares employees of a company for its managers. */
@Injectable()
export class ComparisonService {
  constructor(private readonly prisma: PrismaService) {}

  async compare(
    userId: string,
    { employeeIds, skills: asked }: ComparePeopleDto,
  ): Promise<ComparisonDto> {
    const organizationId = await managedBy(this.prisma, userId);
    const employees = await this.prisma.employee.findMany({
      where: { id: { in: employeeIds }, organizationId },
      select: {
        id: true,
        fullName: true,
        skills: {
          select: { key: true, name: true, level: true, proposedLevel: true },
        },
      },
    });
    // Only of those who are of the company
    const rows =
      employees.length > 0
        ? await this.prisma.$queryRaw<EmployeeProfileRow[]>(
            employeeProfilesQuery(employees.map(({ id }) => id)),
          )
        : [];
    const known = new Map<string, Known & { id: string; fullName: string }>(
      employees.map(({ id, fullName, skills: rated }) => [
        id,
        { id, fullName, rated, profiles: [] },
      ]),
    );
    for (const { employeeId, skills, entries } of rows) {
      known.get(employeeId)?.profiles.push({ skills, entries });
    }
    const people = [...new Set(employeeIds)].flatMap(
      (id) => known.get(id) ?? [],
    );

    const common = commonSkills(people);
    const skills = asked
      ? withoutRepeats(asked)
      : common.slice(0, COMMON_SKILLS);
    const now = new Date();
    const readers = skills.map((name) => skillReader(name, now));
    return {
      skills,
      others: withoutRepeats(common, skills).slice(0, OTHERS_MAX),
      people: people.map((person) => ({
        id: person.id,
        fullName: person.fullName,
        skills: readers.map((read) => read(person)),
      })),
    };
  }
}
