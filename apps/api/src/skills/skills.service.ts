import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { assertIndividual } from '../access/membership';
import { scopeSql } from '../access/profile-access';
import { Prisma } from '../generated/client';
import { skillKey, spellingsOf } from '../people/patterns';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';
import { renewLinksWithLevels } from './levels-in-links';
import {
  type NamedSkill,
  namedSkills,
  type NamingProfile,
} from './named-skills';
import {
  type AddSkillsDto,
  SKILL_GROUP_NAME_MAX,
  SKILL_GROUPS_MAX,
  SKILL_NAME_MAX,
  type SkillListDto,
  SKILLS_MAX,
  type UpdateSkillDto,
  type UpdateSkillGroupDto,
} from './skills.dto';

const taken = (code: 'SKILL_EXISTS' | 'SKILL_GROUP_EXISTS') =>
  new ConflictException({
    statusCode: HttpStatus.CONFLICT,
    message: 'The name is in the list already',
    code,
  });

const full = (what: string, max: number) =>
  new BadRequestException(`No more than ${max} ${what}`);

const byAge: ({ createdAt: 'asc' } | { id: 'asc' })[] = [
  { createdAt: 'asc' },
  { id: 'asc' },
];

/**
 * The skills of a person, one list for all their profiles. For individuals: in a
 * company they will belong to the employee (item 35 of the roadmap).
 */
@Injectable()
export class SkillsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  /** The list with what the profiles and the history have named since it was last read. */
  async find(userId: string): Promise<SkillListDto> {
    await assertIndividual(this.prisma, userId);
    const { fresh } = await this.unlisted(this.prisma, userId);
    return fresh.length === 0
      ? this.list(this.prisma, userId)
      : this.change(userId, (tx) => this.addNamed(tx, userId));
  }

  add(userId: string, { names, groupId }: AddSkillsDto) {
    return this.change(userId, async (tx) => {
      if (groupId) await this.assertGroup(tx, userId, groupId);
      const wanted = new Map(names.map((name) => [skillKey(name), name]));
      if (wanted.has('')) {
        throw new BadRequestException('A name needs a letter or a digit');
      }
      const ids: string[] = [];
      for (const [key, name] of wanted) {
        const where = { userId_key: { userId, key } };
        const stored = await tx.personSkill.findUnique({ where });
        const { id } =
          stored && !stored.removedAt
            ? stored
            : await tx.personSkill.upsert({
                where,
                create: { userId, key, name },
                update: { name, level: null, removedAt: null },
              });
        ids.push(id);
      }
      if ((await this.countOf(tx, userId)) > SKILLS_MAX)
        throw full('skills', SKILLS_MAX);
      if (groupId) await this.append(tx, groupId, ids);
    });
  }

  update(userId: string, id: string, { name, level }: UpdateSkillDto) {
    return this.change(userId, async (tx) => {
      const skill = await this.skill(tx, userId, id);
      const key = name === undefined ? skill.key : skillKey(name);
      if (!key) {
        throw new BadRequestException('A name needs a letter or a digit');
      }
      if (key !== skill.key) {
        const other = await tx.personSkill.findUnique({
          where: { userId_key: { userId, key } },
        });
        if (other && !other.removedAt) throw taken('SKILL_EXISTS');
        if (other) await tx.personSkill.delete({ where: { id: other.id } });
      }
      await tx.personSkill.update({
        where: { id },
        data: { key, name, level },
      });
      const shown = level === undefined ? skill.level : level;
      if (shown !== skill.level || (shown !== null && key !== skill.key)) {
        await renewLinksWithLevels(tx, userId);
      }
      if (key !== skill.key && (await this.isNamed(tx, userId, skill.key))) {
        await tx.personSkill.create({
          data: {
            userId,
            key: skill.key,
            name: skill.name,
            removedAt: new Date(),
          },
        });
      }
    });
  }

  remove(userId: string, id: string) {
    return this.change(userId, async (tx) => {
      const { key, level } = await this.skill(tx, userId, id);
      if (level !== null) await renewLinksWithLevels(tx, userId);
      if (!(await this.isNamed(tx, userId, key))) {
        await tx.personSkill.delete({ where: { id } });
        return;
      }
      await tx.skillInGroup.deleteMany({ where: { skillId: id } });
      await tx.personSkill.update({
        where: { id },
        data: { removedAt: new Date(), level: null },
      });
    });
  }

  addGroup(userId: string, name: string) {
    return this.change(userId, async (tx) => {
      await this.assertFreeGroupName(tx, userId, name);
      const where = { userId, removedAt: null };
      const count = await tx.skillGroup.count({ where });
      if (count >= SKILL_GROUPS_MAX) throw full('groups', SKILL_GROUPS_MAX);
      await tx.skillGroup.create({ data: { userId, name } });
    });
  }

  updateGroup(
    userId: string,
    id: string,
    { name, skillIds }: UpdateSkillGroupDto,
  ) {
    return this.change(userId, async (tx) => {
      const group = await this.assertGroup(tx, userId, id);
      if (name !== undefined && name !== group.name) {
        await this.assertFreeGroupName(tx, userId, name);
        const former = new Set([...group.formerNames, group.name]);
        former.delete(name);
        const formerNames = (await this.named(tx, userId))
          .flatMap(({ groups }) => groups)
          .filter((one) => former.has(one));
        await tx.skillGroup.update({
          where: { id },
          data: { name, formerNames: [...new Set(formerNames)] },
        });
      }
      if (!skillIds) return;
      const wanted = [...new Set(skillIds)];
      const found = await tx.personSkill.count({
        where: { userId, removedAt: null, id: { in: wanted } },
      });
      if (found !== wanted.length) {
        throw new BadRequestException('skillIds names an unknown skill');
      }
      await tx.skillInGroup.deleteMany({ where: { groupId: id } });
      await this.append(tx, id, wanted);
    });
  }

  /** Its skills stay in the list. */
  removeGroup(userId: string, id: string) {
    return this.change(userId, async (tx) => {
      const { name, formerNames } = await this.assertGroup(tx, userId, id);
      const names = new Set([name, ...formerNames]);
      const named = (await this.named(tx, userId)).some(({ groups }) =>
        groups.some((one) => names.has(one)),
      );
      if (!named) {
        await tx.skillGroup.delete({ where: { id } });
        return;
      }
      await tx.skillInGroup.deleteMany({ where: { groupId: id } });
      await tx.skillGroup.update({
        where: { id },
        data: { removedAt: new Date() },
      });
    });
  }

  /** Changes of one user wait for each other; each answers with the new list. */
  private change(
    userId: string,
    run: (tx: Prisma.TransactionClient) => Promise<void>,
  ): Promise<SkillListDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      await assertIndividual(tx, userId);
      await run(tx);
      return this.list(tx, userId);
    });
  }

  private async list(
    db: Prisma.TransactionClient,
    userId: string,
  ): Promise<SkillListDto> {
    const skills = await db.personSkill.findMany({
      where: { userId, removedAt: null },
      select: { id: true, key: true, name: true, level: true },
      orderBy: byAge,
    });
    const groups = await db.skillGroup.findMany({
      where: { userId, removedAt: null },
      select: {
        id: true,
        name: true,
        skills: {
          select: { skillId: true },
          orderBy: [{ position: 'asc' }, { skillId: 'asc' }],
        },
      },
      orderBy: byAge,
    });
    return {
      skills: skills.map((skill) => ({
        ...skill,
        spellings: [...spellingsOf(skill.key)],
      })),
      groups: groups.map(({ skills: inside, ...group }) => ({
        ...group,
        skillIds: inside.map(({ skillId }) => skillId),
      })),
    };
  }

  private async named(
    db: Prisma.TransactionClient,
    userId: string,
  ): Promise<NamedSkill[]> {
    // The history comes last: resumes have the groups and the spelling
    const profiles = await db.$queryRaw<NamingProfile[]>`
      SELECT content -> 'skills' AS skills,
        jsonb_path_query_array(content,
          'lax $.work[*].keywords[*]') || jsonb_path_query_array(content,
          'lax $.projects[*].keywords[*]') AS keywords
      FROM (
        SELECT content, 0 AS part, "createdAt", id
        FROM "ProfileData" WHERE ${scopeSql({ createdById: userId })}
        UNION ALL
        SELECT content, 1, "createdAt", "userId"
        FROM "Experience" WHERE "userId" = ${userId}
      ) AS named
      ORDER BY part, "createdAt", id`;
    // A name of an entry may be longer than a keyword: a sentence is no skill
    return namedSkills(profiles).filter(
      ({ name }) => name.length <= SKILL_NAME_MAX,
    );
  }

  private async isNamed(
    db: Prisma.TransactionClient,
    userId: string,
    key: string,
  ): Promise<boolean> {
    return (await this.named(db, userId)).some((skill) => skill.key === key);
  }

  private countOf(
    db: Prisma.TransactionClient,
    userId: string,
  ): Promise<number> {
    return db.personSkill.count({ where: { userId, removedAt: null } });
  }

  /** What the profiles name, and what of it the list has never had and has room for. */
  private async unlisted(
    db: Prisma.TransactionClient,
    userId: string,
  ): Promise<{ named: NamedSkill[]; fresh: NamedSkill[] }> {
    const named = await this.named(db, userId);
    // Also those taken off the list
    const rows = await db.personSkill.findMany({
      where: { userId },
      select: { key: true },
    });
    const known = new Set(rows.map(({ key }) => key));
    const room = Math.max(SKILLS_MAX - (await this.countOf(db, userId)), 0);
    const fresh = named.filter(({ key }) => !known.has(key)).slice(0, room);
    return { named, fresh };
  }

  /**
   * Adds the skills the list has never had. They go into the groups of the
   * resume, a group the list does not know with all that stands in it. Nothing
   * else changes, so a list the person has put in order stays so.
   */
  private async addNamed(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<void> {
    const { named, fresh } = await this.unlisted(tx, userId);
    // The order of the list is that of the times
    const now = Date.now();
    await tx.personSkill.createMany({
      data: fresh.map(({ key, name }, index) => ({
        userId,
        key,
        name,
        createdAt: new Date(now + index),
      })),
    });
    const listed = await tx.personSkill.findMany({
      where: { userId, removedAt: null },
      select: { id: true, key: true },
    });
    const ids = new Map(listed.map(({ id, key }) => [key, id]));
    const idsIn = (skills: NamedSkill[], group: string) =>
      skills
        .filter(({ groups }) => groups.includes(group))
        .flatMap(({ key }) => ids.get(key) ?? []);

    const stored = await tx.skillGroup.findMany({ where: { userId } });
    let room =
      SKILL_GROUPS_MAX - stored.filter((group) => !group.removedAt).length;
    const names = new Set(fresh.flatMap(({ groups }) => groups));
    for (const [index, name] of [...names].entries()) {
      const group =
        stored.find((one) => one.name === name) ??
        stored.find((one) => one.formerNames.includes(name));
      if (group) {
        if (group.removedAt) continue;
        await this.append(tx, group.id, idsIn(fresh, name));
      } else if (room > 0 && name.length <= SKILL_GROUP_NAME_MAX) {
        room -= 1;
        const { id } = await tx.skillGroup.create({
          data: { userId, name, createdAt: new Date(now + index) },
        });
        await this.append(tx, id, idsIn(named, name));
      }
    }
  }

  /** Puts skills at the end of a group; those in it stay where they are. */
  private async append(
    tx: Prisma.TransactionClient,
    groupId: string,
    skillIds: string[],
  ): Promise<void> {
    const { _max } = await tx.skillInGroup.aggregate({
      where: { groupId },
      _max: { position: true },
    });
    const start = (_max.position ?? -1) + 1;
    await tx.skillInGroup.createMany({
      data: skillIds.map((skillId, index) => ({
        groupId,
        skillId,
        position: start + index,
      })),
      skipDuplicates: true,
    });
  }

  private async skill(
    tx: Prisma.TransactionClient,
    userId: string,
    id: string,
  ) {
    const skill = await tx.personSkill.findFirst({
      where: { id, userId, removedAt: null },
    });
    if (!skill) throw new NotFoundException(`Skill with ID ${id} not found`);
    return skill;
  }

  private async assertGroup(
    tx: Prisma.TransactionClient,
    userId: string,
    id: string,
  ) {
    const group = await tx.skillGroup.findFirst({
      where: { id, userId, removedAt: null },
    });
    if (!group) throw new NotFoundException(`Group with ID ${id} not found`);
    return group;
  }

  private async assertFreeGroupName(
    tx: Prisma.TransactionClient,
    userId: string,
    name: string,
  ): Promise<void> {
    const other = await tx.skillGroup.findUnique({
      where: { userId_name: { userId, name } },
    });
    if (other && !other.removedAt) throw taken('SKILL_GROUP_EXISTS');
    if (other) await tx.skillGroup.delete({ where: { id: other.id } });
  }
}
