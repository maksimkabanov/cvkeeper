import { User as _User } from './user';
import { Company as _Company } from './company';
import { CompanyInvitation as _CompanyInvitation } from './company_invitation';
import { UnconfirmedAccounts as _UnconfirmedAccounts } from './unconfirmed_accounts';
import { RefreshToken as _RefreshToken } from './refresh_token';
import { EmailCode as _EmailCode } from './email_code';
import { AccountDeletion as _AccountDeletion } from './account_deletion';
import { AccountPlan as _AccountPlan } from './account_plan';
import { AccountPlansOrder as _AccountPlansOrder } from './account_plans_order';
import { PlanInvitation as _PlanInvitation } from './plan_invitation';
import { PlanInvitationUse as _PlanInvitationUse } from './plan_invitation_use';
import { PlanRequest as _PlanRequest } from './plan_request';
import { BusinessRequest as _BusinessRequest } from './business_request';
import { Feedback as _Feedback } from './feedback';

export namespace PrismaModel {
  export class User extends _User {}
  export class Company extends _Company {}
  export class CompanyInvitation extends _CompanyInvitation {}
  export class UnconfirmedAccounts extends _UnconfirmedAccounts {}
  export class RefreshToken extends _RefreshToken {}
  export class EmailCode extends _EmailCode {}
  export class AccountDeletion extends _AccountDeletion {}
  export class AccountPlan extends _AccountPlan {}
  export class AccountPlansOrder extends _AccountPlansOrder {}
  export class PlanInvitation extends _PlanInvitation {}
  export class PlanInvitationUse extends _PlanInvitationUse {}
  export class PlanRequest extends _PlanRequest {}
  export class BusinessRequest extends _BusinessRequest {}
  export class Feedback extends _Feedback {}

  export const extraModels = [
    User,
    Company,
    CompanyInvitation,
    UnconfirmedAccounts,
    RefreshToken,
    EmailCode,
    AccountDeletion,
    AccountPlan,
    AccountPlansOrder,
    PlanInvitation,
    PlanInvitationUse,
    PlanRequest,
    BusinessRequest,
    Feedback,
  ];
}
