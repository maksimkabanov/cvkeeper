import { ConflictException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

import type { CompanyMembership } from '../../companies/company-accounts';
import type { PlanCode } from '../../generated/client';
import { isCompanyPlan } from './plans';

export const WRONG_KINDS = [
  'COMPANIES_ONLY',
  'OWNER_ONLY',
  'INDIVIDUALS_ONLY',
] as const;

/** Body of the 409 for a plan the account can make no use of. */
export class WrongPlanKindDto {
  @ApiProperty({ example: 409 })
  statusCode!: number;

  @ApiProperty()
  message!: string;

  @ApiProperty({
    enum: WRONG_KINDS,
    description:
      'COMPANIES_ONLY: a plan of a company, and the account has none; OWNER_ONLY: only the owner of the company gets a plan for it; INDIVIDUALS_ONLY: a plan of a person, and the account belongs to a company',
  })
  code!: (typeof WRONG_KINDS)[number];
}

/** Refuses (409) a plan of a company to a person, and the reverse. */
export function assertPlanFits(
  plan: PlanCode,
  membership: CompanyMembership | undefined,
): void {
  if (!isCompanyPlan(plan)) {
    if (membership) {
      throw wrongPlanKind(
        'INDIVIDUALS_ONLY',
        'The account belongs to a company',
      );
    }
    return;
  }
  if (!membership)
    throw wrongPlanKind('COMPANIES_ONLY', 'The account has no company');
  if (!membership.owner) {
    throw wrongPlanKind(
      'OWNER_ONLY',
      'The plan of a company is given to its owner',
    );
  }
}

export function wrongPlanKind(code: WrongPlanKindDto['code'], message: string) {
  const body: WrongPlanKindDto = { statusCode: 409, message, code };
  return new ConflictException(body);
}
