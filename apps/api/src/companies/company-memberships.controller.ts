import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import {
  CompanyMembershipsGuard,
  type CompaniesOpen,
  type CompanyMembership,
} from '@repo/common-auth';
import { ArrayMaxSize, IsArray, IsString } from 'class-validator';
import { PrismaService } from '../prisma.service';
import { companiesEnabled } from './companies-enabled';

export class CompanyMembershipsQueryDto {
  /** As many as a page of the admin has. */
  @IsArray()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  userIds!: string[];
}

/**
 * Called by the auth service only, which does not know who owns a company and
 * has to, before it gives a plan. The path is outside `/api`, so the gateway
 * never routes to it, and it takes only the auth service's own token.
 */
@ApiExcludeController()
@UseGuards(CompanyMembershipsGuard)
@Controller('internal/company-memberships')
export class CompanyMembershipsController {
  constructor(private readonly prisma: PrismaService) {}

  /** The accounts that belong to a company; the others are left out. */
  @Post()
  @HttpCode(HttpStatus.OK)
  async find(
    @Body() { userIds }: CompanyMembershipsQueryDto,
  ): Promise<CompanyMembership[]> {
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds }, organizationId: { not: null } },
      select: {
        id: true,
        organization: { select: { name: true } },
        manager: { select: { role: true } },
      },
    });
    return users.flatMap(({ id, organization, manager }) =>
      organization
        ? [
            {
              userId: id,
              company: organization.name,
              owner: manager?.role === 'OWNER',
            },
          ]
        : [],
    );
  }

  /** Whether who gets a plan of a company may make one for it. */
  @Post('open')
  @HttpCode(HttpStatus.OK)
  open(): CompaniesOpen {
    return { open: companiesEnabled() };
  }
}
