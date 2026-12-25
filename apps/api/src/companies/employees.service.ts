import {
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { lockCompany, membershipOf } from '../access/membership';
import { Entitlements } from '../entitlements/entitlements.service';
import { ManagerRole, type Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { lockUser, UsersService } from '../users/users.service';
import {
  CreateEmployeeDto,
  EmployeeDto,
  EmployeeListDto,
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

/** The order of names everywhere, see the collation `natural_order`. */
const byName = new Intl.Collator('en', { numeric: true });

/** The people a company keeps profiles of. Only its managers come here. */
@Injectable()
export class EmployeesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly entitlements: Entitlements,
  ) {}

  async list(userId: string): Promise<EmployeeListDto> {
    const organizationId = await this.managedBy(userId);
    const [employees, { limit }] = await Promise.all([
      this.prisma.employee.findMany({
        where: { organizationId },
        select: SHOWN,
      }),
      this.entitlements.employeesOf(organizationId),
    ]);
    return {
      items: employees
        .map(toDto)
        .sort(
          (a, b) =>
            byName.compare(a.fullName, b.fullName) || (a.id < b.id ? -1 : 1),
        ),
      limit,
    };
  }

  create(userId: string, dto: CreateEmployeeDto): Promise<EmployeeDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const organizationId = await this.lockManaged(tx, userId);
      await this.entitlements.assertEmployeeRoom(tx, organizationId);
      const { fullName, email } = dto;
      return toDto(
        await tx.employee.create({
          data: { fullName, email, organizationId },
          select: SHOWN,
        }),
      );
    });
  }

  async update(
    id: string,
    userId: string,
    { fullName, email }: UpdateEmployeeDto,
  ): Promise<EmployeeDto> {
    const organizationId = await this.managedBy(userId);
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
      const organizationId = await this.lockManaged(tx, userId);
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

  /** `managedBy`, true until the transaction ends. */
  private async lockManaged(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<string> {
    await lockCompany(tx, await this.managedBy(userId, tx));
    // The company may have been deleted during the wait
    return this.managedBy(userId, tx);
  }

  /** The company the user manages; 403 for anybody else. */
  private async managedBy(
    userId: string,
    db: Pick<Prisma.TransactionClient, 'user'> = this.prisma,
  ): Promise<string> {
    const membership = await membershipOf(db, userId);
    if (!membership?.role) {
      throw new ForbiddenException('Only managers of a company have employees');
    }
    return membership.organizationId;
  }
}
