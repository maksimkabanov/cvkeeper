import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { likeAnyOf } from '@repo/same-person';
import {
  lockCompany,
  lockManaged,
  managedBy,
  membershipOf,
} from '../access/membership';
import { Entitlements } from '../entitlements/entitlements.service';
import { ManagerRole, type Prisma } from '../generated/client';
import { PAGE_LIMIT_DEFAULT } from '../pagination/pagination';
import { lockProfiles, SAVE_WAIT } from '../profile-data/lock-profiles';
import { PrismaService } from '../prisma.service';
import { lockUser, UsersService } from '../users/users.service';
import {
  decodePosition,
  employeesQuery,
  encodePosition,
} from './employee-page';
import {
  AddedEmployeesDto,
  AlikeEmployeesDto,
  AssignedProfilesDto,
  ComparedPeopleDto,
  CreateEmployeeDto,
  EmployeeDto,
  EmployeeListDto,
  EmployeeQueryDto,
  EmployeeTailoringDto,
  PersonOfProfilesDto,
  ProfileWithoutEmployeeDto,
  SetEmployeeTailoringDto,
  UpdateEmployeeDto,
} from './employees.dto';

const SHOWN = {
  id: true,
  fullName: true,
  email: true,
  createdAt: true,
  _count: { select: { profileData: true } },
  user: { select: { manager: { select: { role: true } } } },
} satisfies Prisma.EmployeeSelect;

type ShownEmployee = Prisma.EmployeeGetPayload<{ select: typeof SHOWN }>;

const toDto = ({ _count, user, ...employee }: ShownEmployee): EmployeeDto => ({
  ...employee,
  profiles: _count.profileData,
  hasAccount: user !== null,
  manages: Boolean(user?.manager),
});

const notFound = (id: string) =>
  new NotFoundException(`Employee with ID ${id} not found`);

/** The people a company keeps profiles of. Only its managers come here. */
@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
  ) {}

  async findPage(
    userId: string,
    { limit: size = PAGE_LIMIT_DEFAULT, cursor, q = '' }: EmployeeQueryDto,
  ): Promise<EmployeeListDto> {
    const after = cursor === undefined ? undefined : decodePosition(cursor);
    const organizationId = await managedBy(this.prisma, userId);
    const [rows, total, { limit }] = await Promise.all([
      this.prisma.$queryRaw<EmployeeDto[]>(
        // One row more tells whether there is a next page
        employeesQuery(organizationId, q, after, size + 1),
      ),
      this.prisma.employee.count({ where: { organizationId } }),
      this.entitlements.employeesOf(organizationId),
    ]);
    const items = rows.slice(0, size);
    const last = items.at(-1);
    return {
      items,
      nextCursor:
        rows.length > items.length && last ? encodePosition(last) : null,
      total,
      limit,
    };
  }

  async findOne(id: string, userId: string): Promise<EmployeeDto> {
    const organizationId = await managedBy(this.prisma, userId);
    const employee = await this.prisma.employee.findFirst({
      where: { id, organizationId },
      select: SHOWN,
    });
    if (!employee) throw notFound(id);
    return toDto(employee);
  }

  /** The names are compared here: Postgres does not know one name in two alphabets. */
  async alike(
    userId: string,
    { people, ids }: ComparedPeopleDto,
  ): Promise<AlikeEmployeesDto> {
    const organizationId = await managedBy(this.prisma, userId);
    const [employees, { limit }] = await Promise.all([
      this.prisma.employee.findMany({
        where: { organizationId },
        select: SHOWN,
        orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      }),
      this.entitlements.employeesOf(organizationId),
    ]);
    const found = new Set([
      ...ids,
      ...likeAnyOf(employees, people).map(({ id }) => id),
    ]);
    const items = employees.filter(({ id }) => found.has(id)).map(toDto);
    return { items, total: employees.length, limit };
  }

  create(userId: string, dto: CreateEmployeeDto): Promise<EmployeeDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      return this.add(tx, await lockManaged(tx, userId), dto);
    });
  }

  /** The same in a transaction that holds `lockCompany`. */
  async add(
    tx: Prisma.TransactionClient,
    organizationId: string,
    { fullName, email }: CreateEmployeeDto,
  ): Promise<EmployeeDto> {
    await this.entitlements.assertEmployeeRoom(tx, organizationId);
    return toDto(
      await tx.employee.create({
        data: { fullName, email, organizationId },
        select: SHOWN,
      }),
    );
  }

  /**
   * Adds the people of a list, all or none. Who has the email of an employee, or
   * of somebody earlier in the list, is left out: another manager may have added
   * them meanwhile. Without an email everybody is added, as two people may share a
   * name: who sends the list has compared the names.
   */
  addMany(
    userId: string,
    people: CreateEmployeeDto[],
  ): Promise<AddedEmployeesDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const organizationId = await lockManaged(tx, userId);
      const known = await tx.employee.findMany({
        where: { organizationId, email: { not: null } },
        select: { email: true },
      });
      const emails = new Set(known.map(({ email }) => email?.toLowerCase()));
      const data = people.flatMap(({ fullName, email }) => {
        const key = email?.toLowerCase();
        if (key && emails.has(key)) return [];
        if (key) emails.add(key);
        return [{ fullName, email, organizationId }];
      });
      if (data.length === 0) return { added: 0 };
      await this.entitlements.assertEmployeeRoom(
        tx,
        organizationId,
        data.length,
      );
      const { count } = await tx.employee.createMany({ data });
      return { added: count };
    });
  }

  /** The profiles of the company that nobody is chosen for, newest first. */
  async profilesWithout(userId: string): Promise<ProfileWithoutEmployeeDto[]> {
    const organizationId = await managedBy(this.prisma, userId);
    return this.prisma.$queryRaw<ProfileWithoutEmployeeDto[]>`
      SELECT id, title, content #>> '{basics,name}' AS name,
        content #>> '{basics,email}' AS email
      FROM "ProfileData"
      WHERE "organizationId" = ${organizationId} AND "employeeId" IS NULL
      ORDER BY "updatedAt" DESC, id DESC`;
  }

  /**
   * Gives profiles without an employee to those named, all or none of them, and
   * adds the new ones. Who has an employee by now keeps them: another manager has
   * chosen. So does the employee with the email of a new one: they get the
   * profiles. The employees do not see the profiles yet.
   */
  assignProfiles(
    userId: string,
    people: PersonOfProfilesDto[],
  ): Promise<AssignedProfilesDto> {
    const asked = people.flatMap(({ profileIds }) => profileIds);
    if (new Set(asked).size < asked.length) {
      throw new BadRequestException('A profile is of one person');
    }
    if (people.some((one) => !one.employeeId === !one.newEmployee)) {
      throw new BadRequestException(
        'Exactly one of employeeId and newEmployee is needed',
      );
    }
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const organizationId = await lockManaged(tx, userId);
      const free = new Map(
        (await lockProfiles(tx, { organizationId }, asked))
          .filter(({ employeeId }) => employeeId === null)
          .map(({ id, updatedAt }) => [id, updatedAt]),
      );
      const employees = await tx.employee.findMany({
        where: { organizationId },
        select: { id: true, email: true },
      });
      const ids = new Set(employees.map(({ id }) => id));
      const byEmail = new Map(
        employees.flatMap(({ id, email }) =>
          email ? [[email.toLowerCase(), id] as const] : [],
        ),
      );
      const added: Prisma.EmployeeCreateManyInput[] = [];
      const profiles = people.flatMap(
        ({ profileIds, employeeId, newEmployee }) => {
          if (employeeId && !ids.has(employeeId)) {
            throw new BadRequestException(
              `employeeId ${employeeId} is not an employee of the company`,
            );
          }
          const left = profileIds.flatMap((id) => {
            const before = free.get(id);
            return before ? [{ id, before }] : [];
          });
          if (left.length === 0) return [];
          const email = newEmployee?.email?.toLowerCase();
          let owner = employeeId ?? (email && byEmail.get(email));
          if (!owner) {
            owner = randomUUID();
            const { fullName } = newEmployee!;
            added.push({
              id: owner,
              fullName,
              email: newEmployee!.email,
              organizationId,
            });
            if (email) byEmail.set(email, owner);
          }
          const given = owner;
          return left.map((profile) => ({ ...profile, employeeId: given }));
        },
      );
      if (profiles.length === 0) {
        throw new NotFoundException('No profile without an employee');
      }
      if (added.length > 0) {
        await this.entitlements.assertEmployeeRoom(
          tx,
          organizationId,
          added.length,
        );
        await tx.employee.createMany({ data: added });
      }
      const updatedAt = new Date();
      await tx.$executeRaw`
        UPDATE "ProfileData" p SET "employeeId" = given."employeeId",
          visibility = 'INTERNAL', "employeeAccess" = 'READ', "updatedAt" = ${updatedAt}
        FROM unnest(${profiles.map(({ id }) => id)}::text[],
          ${profiles.map(({ employeeId }) => employeeId)}::text[]) AS given (id, "employeeId")
        WHERE p.id = given.id`;
      return { added: added.length, updatedAt, profiles };
    }, SAVE_WAIT);
  }

  async update(
    id: string,
    userId: string,
    { fullName, email }: UpdateEmployeeDto,
  ): Promise<EmployeeDto> {
    const organizationId = await managedBy(this.prisma, userId);
    const [employee] = await this.prisma.employee.updateManyAndReturn({
      where: { id, organizationId },
      data: { fullName, email },
      select: { id: true },
    });
    if (!employee) throw notFound(id);
    const shown = await this.prisma.employee.findUnique({
      where: { id },
      select: SHOWN,
    });
    // Deleted in the meantime
    if (!shown) throw notFound(id);
    return toDto(shown);
  }

  /**
   * Deletes the employee with all their profiles and the links to these. One who
   * has an account goes with it, which `auth` deletes.
   */
  async remove(id: string, userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const organizationId = await lockManaged(tx, userId);
      const { count } = await tx.employee.deleteMany({
        where: { id, organizationId, userId: null },
      });
      if (count > 0) return;
      const kept = await tx.employee.count({ where: { id, organizationId } });
      if (kept === 0) throw notFound(id);
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        message: 'The employee has an account: the owner deletes both together',
        code: 'EMPLOYEE_HAS_ACCOUNT',
      });
    });
  }

  /** How much employees may tailor, for who manages the company. */
  async tailoring(userId: string): Promise<EmployeeTailoringDto> {
    return this.entitlements.employeeTailoringOf(
      await managedBy(this.prisma, userId),
    );
  }

  /** Only the owner decides on it, who pays for the plan. */
  async setTailoring(
    userId: string,
    { perEmployee }: SetEmployeeTailoringDto,
  ): Promise<EmployeeTailoringDto> {
    const { count } = await this.prisma.organization.updateMany({
      where: { managers: { some: { userId, role: ManagerRole.OWNER } } },
      data: { employeeTailorings: perEmployee },
    });
    if (count === 0) throw new ForbiddenException('Only the owner may do this');
    return this.tailoring(userId);
  }

  /** Lets an employee manage the company, or no longer. Only its owner may. */
  async setManager(
    id: string,
    ownerId: string,
    manages: boolean,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, ownerId);
      const membership = await membershipOf(tx, ownerId);
      if (membership?.role !== ManagerRole.OWNER) {
        throw new ForbiddenException('Only the owner chooses the managers');
      }
      const { organizationId } = membership;
      const accountOf = () =>
        tx.employee.findFirst({
          where: { id, organizationId },
          select: { user: { select: { id: true, deactivatedAt: true } } },
        });
      const account = (await accountOf())?.user;
      // Users before the company, as everybody locks them
      if (account) await lockUser(tx, account.id);
      await lockCompany(tx, organizationId);
      const employee = await accountOf();
      if (!employee) throw notFound(id);
      const { user } = employee;
      if (!manages) {
        if (!user) return;
        await tx.organizationManager.deleteMany({
          where: { userId: user.id, role: ManagerRole.MANAGER },
        });
        return;
      }
      if (!user || user.deactivatedAt || user.id !== account?.id) {
        throw new ConflictException({
          statusCode: HttpStatus.CONFLICT,
          message: 'The employee has no active account',
          code: 'NO_ACCOUNT',
        });
      }
      const { id: userId } = user;
      const role = ManagerRole.MANAGER;
      if (await tx.organizationManager.count({ where: { userId } })) return;
      await this.entitlements.assertManagerRoom(tx, organizationId);
      await tx.organizationManager.create({
        data: { userId, organizationId, role },
      });
    });
  }
}
