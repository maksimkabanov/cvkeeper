import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  lockCompany,
  lockManaged,
  managedBy,
  membershipOf,
} from '../access/membership';
import { Prisma } from '../generated/client';
import { skillKey } from '../people/patterns';
import { PrismaService } from '../prisma.service';
import { SAVE_WAIT } from '../profile-data/lock-profiles';
import type {
  EmployeeSkillsDto,
  ProposeSkillDto,
  SetEmployeeSkillDto,
  SkillProposalsDto,
} from './employee-skills.dto';
import { namedSkills, type NamingProfile } from './named-skills';
import { SKILL_NAME_MAX, SKILLS_MAX } from './skills.dto';

type Levels = { level: number | null; proposedLevel: number | null };

type Reader = 'MANAGER' | 'EMPLOYEE';

const changed = () =>
  new ConflictException({
    statusCode: HttpStatus.CONFLICT,
    message: 'The proposed level is another one by now',
    code: 'SKILL_CHANGED',
  });

/**
 * How well the people of a company know what their profiles name. An employee
 * proposes levels, a manager approves them or sets others.
 */
@Injectable()
export class EmployeeSkillsService {
  constructor(private readonly prisma: PrismaService) {}

  async find(userId: string, employeeId: string): Promise<EmployeeSkillsDto> {
    const organizationId = await managedBy(this.prisma, userId);
    await this.assertEmployee(this.prisma, organizationId, employeeId);
    return this.list(this.prisma, employeeId, 'MANAGER');
  }

  async set(
    userId: string,
    employeeId: string,
    { name, level, proposedLevel: decided }: SetEmployeeSkillDto,
  ): Promise<EmployeeSkillsDto> {
    if (level === undefined && decided === undefined) {
      throw new BadRequestException('level or proposedLevel is needed');
    }
    return this.prisma.$transaction(async (tx) => {
      const organizationId = await lockManaged(tx, userId);
      await this.assertEmployee(tx, organizationId, employeeId);
      await this.change(tx, employeeId, name, (before) => {
        const decides = decided !== undefined;
        // Another manager has decided meanwhile, or the employee changed it
        if (decides && before.proposedLevel !== decided) throw changed();
        const next = level === undefined ? before.level : level;
        const answered = decides || before.proposedLevel === next;
        return {
          level: next,
          proposedLevel: answered ? null : before.proposedLevel,
        };
      });
      return this.list(tx, employeeId, 'MANAGER');
    }, SAVE_WAIT);
  }

  async findOwn(userId: string): Promise<EmployeeSkillsDto> {
    const { id } = await this.employeeOf(this.prisma, userId);
    return this.list(this.prisma, id, 'EMPLOYEE');
  }

  propose(
    userId: string,
    { name, level: proposed }: ProposeSkillDto,
  ): Promise<EmployeeSkillsDto> {
    return this.prisma.$transaction(async (tx) => {
      const { organizationId } = await this.employeeOf(tx, userId);
      await lockCompany(tx, organizationId);
      // The account may have been stopped during the wait
      const { id } = await this.employeeOf(tx, userId);
      if (proposed !== null) {
        const key = skillKey(name);
        const { skills } = await this.list(tx, id, 'EMPLOYEE');
        if (!skills.some((skill) => skill.key === key)) {
          throw new BadRequestException('No profile of the user names it');
        }
      }
      await this.change(tx, id, name, ({ level }) => ({
        level,
        proposedLevel: proposed === level ? null : proposed,
      }));
      return this.list(tx, id, 'EMPLOYEE');
    }, SAVE_WAIT);
  }

  async proposals(userId: string): Promise<SkillProposalsDto[]> {
    const organizationId = await managedBy(this.prisma, userId);
    const waits = { proposedLevel: { not: null } };
    const employees = await this.prisma.employee.findMany({
      where: { organizationId, skills: { some: waits } },
      select: {
        id: true,
        fullName: true,
        _count: { select: { skills: { where: waits } } },
      },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
    });
    return employees.map(({ id, fullName, _count }) => ({
      employeeId: id,
      fullName,
      count: _count.skills,
    }));
  }

  /** Under `lockCompany`. A skill left without any level loses its row. */
  private async change(
    tx: Prisma.TransactionClient,
    employeeId: string,
    name: string,
    next: (before: Levels) => Levels,
  ): Promise<void> {
    const key = skillKey(name);
    const where = { employeeId_key: { employeeId, key } };
    const stored = await tx.employeeSkill.findUnique({ where });
    const levels = next(stored ?? { level: null, proposedLevel: null });
    if (levels.level === null && levels.proposedLevel === null) {
      await tx.employeeSkill.deleteMany({ where: { employeeId, key } });
      return;
    }
    if (stored) {
      await tx.employeeSkill.update({ where, data: levels });
      return;
    }
    if (
      (await tx.employeeSkill.count({ where: { employeeId } })) >= SKILLS_MAX
    ) {
      throw new BadRequestException(`No more than ${SKILLS_MAX} skills`);
    }
    await tx.employeeSkill.create({
      data: { employeeId, key, name, ...levels },
    });
  }

  private async employeeOf(
    db: Prisma.TransactionClient,
    userId: string,
  ): Promise<{ id: string; organizationId: string }> {
    const membership = await membershipOf(db, userId);
    const employee =
      membership && !membership.stopped
        ? await db.employee.findUnique({
            where: { userId },
            select: { id: true, organizationId: true },
          })
        : null;
    if (!employee) {
      throw new ForbiddenException('Only employees of a company have this');
    }
    return employee;
  }

  private async assertEmployee(
    db: Prisma.TransactionClient,
    organizationId: string,
    id: string,
  ): Promise<void> {
    if ((await db.employee.count({ where: { id, organizationId } })) === 0) {
      throw new NotFoundException(`Employee with ID ${id} not found`);
    }
  }

  private async list(
    db: Prisma.TransactionClient,
    employeeId: string,
    reader: Reader,
  ): Promise<EmployeeSkillsDto> {
    // An employee must not learn what the profiles they do not see name
    const seen =
      reader === 'MANAGER'
        ? Prisma.empty
        : Prisma.sql`AND visibility = 'SHARED_WITH_EMPLOYEE'`;
    const profiles = await db.$queryRaw<NamingProfile[]>`
      SELECT content -> 'skills' AS skills,
        jsonb_path_query_array(content, 'lax $.work[*].keywords[*]')
          || jsonb_path_query_array(content, 'lax $.projects[*].keywords[*]') AS keywords
      FROM "ProfileData"
      WHERE "employeeId" = ${employeeId} ${seen}
      ORDER BY "createdAt", id`;
    const rated = await db.employeeSkill.findMany({
      where: { employeeId },
      select: { key: true, name: true, level: true, proposedLevel: true },
    });
    const skills = new Map<string, EmployeeSkillsDto['skills'][number]>();
    for (const { key, name } of namedSkills(profiles)) {
      // A name of an entry may be longer than a keyword: a sentence is no skill
      if (name.length <= SKILL_NAME_MAX) {
        skills.set(key, { key, name, level: null, proposedLevel: null });
      }
    }
    // A level stays when no profile names the skill any more
    for (const skill of rated) {
      const named = skills.get(skill.key);
      if (reader === 'EMPLOYEE' && !named && skill.proposedLevel === null) {
        continue;
      }
      skills.set(skill.key, { ...skill, name: named?.name ?? skill.name });
    }
    return {
      skills: [...skills.values()].sort((a, b) => a.name.localeCompare(b.name)),
    };
  }
}
