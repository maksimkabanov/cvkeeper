import { UserRelations as _UserRelations } from './user_relations';
import { PhotoRelations as _PhotoRelations } from './photo_relations';
import { OrganizationRelations as _OrganizationRelations } from './organization_relations';
import { HandleRelations as _HandleRelations } from './handle_relations';
import { OrganizationBrandRelations as _OrganizationBrandRelations } from './organization_brand_relations';
import { ClientNameRelations as _ClientNameRelations } from './client_name_relations';
import { EmployeeRelations as _EmployeeRelations } from './employee_relations';
import { EmployeeSkillRelations as _EmployeeSkillRelations } from './employee_skill_relations';
import { OrganizationManagerRelations as _OrganizationManagerRelations } from './organization_manager_relations';
import { UserPreferencesRelations as _UserPreferencesRelations } from './user_preferences_relations';
import { PersonSkillRelations as _PersonSkillRelations } from './person_skill_relations';
import { ExperienceRelations as _ExperienceRelations } from './experience_relations';
import { SkillGroupRelations as _SkillGroupRelations } from './skill_group_relations';
import { SkillInGroupRelations as _SkillInGroupRelations } from './skill_in_group_relations';
import { UsageCounterRelations as _UsageCounterRelations } from './usage_counter_relations';
import { SiteCountRelations as _SiteCountRelations } from './site_count_relations';
import { ProfileDataRelations as _ProfileDataRelations } from './profile_data_relations';
import { ProfileRevisionRelations as _ProfileRevisionRelations } from './profile_revision_relations';
import { ProfileDraftRelations as _ProfileDraftRelations } from './profile_draft_relations';
import { NotificationRelations as _NotificationRelations } from './notification_relations';
import { ResumeLinkRelations as _ResumeLinkRelations } from './resume_link_relations';
import { OfferRelations as _OfferRelations } from './offer_relations';
import { OfferPersonRelations as _OfferPersonRelations } from './offer_person_relations';
import { PageTicketRelations as _PageTicketRelations } from './page_ticket_relations';
import { JobRelations as _JobRelations } from './job_relations';
import { VacancyRelations as _VacancyRelations } from './vacancy_relations';
import { VacancyProfileRelations as _VacancyProfileRelations } from './vacancy_profile_relations';
import { AccountRelations as _AccountRelations } from './account_relations';
import { CompanyInvitationRelations as _CompanyInvitationRelations } from './company_invitation_relations';
import { UnconfirmedAccountsRelations as _UnconfirmedAccountsRelations } from './unconfirmed_accounts_relations';
import { RefreshTokenRelations as _RefreshTokenRelations } from './refresh_token_relations';
import { EmailCodeRelations as _EmailCodeRelations } from './email_code_relations';
import { AccountPlanRelations as _AccountPlanRelations } from './account_plan_relations';
import { PlanInvitationRelations as _PlanInvitationRelations } from './plan_invitation_relations';
import { PlanInvitationUseRelations as _PlanInvitationUseRelations } from './plan_invitation_use_relations';
import { PlanRequestRelations as _PlanRequestRelations } from './plan_request_relations';
import { BusinessRequestRelations as _BusinessRequestRelations } from './business_request_relations';
import { FeedbackRelations as _FeedbackRelations } from './feedback_relations';
import { User as _User } from './user';
import { Photo as _Photo } from './photo';
import { Organization as _Organization } from './organization';
import { Handle as _Handle } from './handle';
import { OrganizationBrand as _OrganizationBrand } from './organization_brand';
import { ClientName as _ClientName } from './client_name';
import { Employee as _Employee } from './employee';
import { EmployeeSkill as _EmployeeSkill } from './employee_skill';
import { OrganizationManager as _OrganizationManager } from './organization_manager';
import { UserPreferences as _UserPreferences } from './user_preferences';
import { PersonSkill as _PersonSkill } from './person_skill';
import { Experience as _Experience } from './experience';
import { SkillGroup as _SkillGroup } from './skill_group';
import { SkillInGroup as _SkillInGroup } from './skill_in_group';
import { UsageCounter as _UsageCounter } from './usage_counter';
import { SiteCount as _SiteCount } from './site_count';
import { ProfileData as _ProfileData } from './profile_data';
import { ProfileRevision as _ProfileRevision } from './profile_revision';
import { ProfileDraft as _ProfileDraft } from './profile_draft';
import { Notification as _Notification } from './notification';
import { ResumeLink as _ResumeLink } from './resume_link';
import { Offer as _Offer } from './offer';
import { OfferPerson as _OfferPerson } from './offer_person';
import { PageTicket as _PageTicket } from './page_ticket';
import { Job as _Job } from './job';
import { Vacancy as _Vacancy } from './vacancy';
import { VacancyProfile as _VacancyProfile } from './vacancy_profile';
import { Account as _Account } from './account';
import { CompanyInvitation as _CompanyInvitation } from './company_invitation';
import { UnconfirmedAccounts as _UnconfirmedAccounts } from './unconfirmed_accounts';
import { RefreshToken as _RefreshToken } from './refresh_token';
import { EmailCode as _EmailCode } from './email_code';
import { AccountPlan as _AccountPlan } from './account_plan';
import { PlanInvitation as _PlanInvitation } from './plan_invitation';
import { PlanInvitationUse as _PlanInvitationUse } from './plan_invitation_use';
import { PlanRequest as _PlanRequest } from './plan_request';
import { BusinessRequest as _BusinessRequest } from './business_request';
import { Feedback as _Feedback } from './feedback';

export namespace PrismaModel {
  export class UserRelations extends _UserRelations {}
  export class PhotoRelations extends _PhotoRelations {}
  export class OrganizationRelations extends _OrganizationRelations {}
  export class HandleRelations extends _HandleRelations {}
  export class OrganizationBrandRelations extends _OrganizationBrandRelations {}
  export class ClientNameRelations extends _ClientNameRelations {}
  export class EmployeeRelations extends _EmployeeRelations {}
  export class EmployeeSkillRelations extends _EmployeeSkillRelations {}
  export class OrganizationManagerRelations extends _OrganizationManagerRelations {}
  export class UserPreferencesRelations extends _UserPreferencesRelations {}
  export class PersonSkillRelations extends _PersonSkillRelations {}
  export class ExperienceRelations extends _ExperienceRelations {}
  export class SkillGroupRelations extends _SkillGroupRelations {}
  export class SkillInGroupRelations extends _SkillInGroupRelations {}
  export class UsageCounterRelations extends _UsageCounterRelations {}
  export class SiteCountRelations extends _SiteCountRelations {}
  export class ProfileDataRelations extends _ProfileDataRelations {}
  export class ProfileRevisionRelations extends _ProfileRevisionRelations {}
  export class ProfileDraftRelations extends _ProfileDraftRelations {}
  export class NotificationRelations extends _NotificationRelations {}
  export class ResumeLinkRelations extends _ResumeLinkRelations {}
  export class OfferRelations extends _OfferRelations {}
  export class OfferPersonRelations extends _OfferPersonRelations {}
  export class PageTicketRelations extends _PageTicketRelations {}
  export class JobRelations extends _JobRelations {}
  export class VacancyRelations extends _VacancyRelations {}
  export class VacancyProfileRelations extends _VacancyProfileRelations {}
  export class AccountRelations extends _AccountRelations {}
  export class CompanyInvitationRelations extends _CompanyInvitationRelations {}
  export class UnconfirmedAccountsRelations extends _UnconfirmedAccountsRelations {}
  export class RefreshTokenRelations extends _RefreshTokenRelations {}
  export class EmailCodeRelations extends _EmailCodeRelations {}
  export class AccountPlanRelations extends _AccountPlanRelations {}
  export class PlanInvitationRelations extends _PlanInvitationRelations {}
  export class PlanInvitationUseRelations extends _PlanInvitationUseRelations {}
  export class PlanRequestRelations extends _PlanRequestRelations {}
  export class BusinessRequestRelations extends _BusinessRequestRelations {}
  export class FeedbackRelations extends _FeedbackRelations {}
  export class User extends _User {}
  export class Photo extends _Photo {}
  export class Organization extends _Organization {}
  export class Handle extends _Handle {}
  export class OrganizationBrand extends _OrganizationBrand {}
  export class ClientName extends _ClientName {}
  export class Employee extends _Employee {}
  export class EmployeeSkill extends _EmployeeSkill {}
  export class OrganizationManager extends _OrganizationManager {}
  export class UserPreferences extends _UserPreferences {}
  export class PersonSkill extends _PersonSkill {}
  export class Experience extends _Experience {}
  export class SkillGroup extends _SkillGroup {}
  export class SkillInGroup extends _SkillInGroup {}
  export class UsageCounter extends _UsageCounter {}
  export class SiteCount extends _SiteCount {}
  export class ProfileData extends _ProfileData {}
  export class ProfileRevision extends _ProfileRevision {}
  export class ProfileDraft extends _ProfileDraft {}
  export class Notification extends _Notification {}
  export class ResumeLink extends _ResumeLink {}
  export class Offer extends _Offer {}
  export class OfferPerson extends _OfferPerson {}
  export class PageTicket extends _PageTicket {}
  export class Job extends _Job {}
  export class Vacancy extends _Vacancy {}
  export class VacancyProfile extends _VacancyProfile {}
  export class Account extends _Account {}
  export class CompanyInvitation extends _CompanyInvitation {}
  export class UnconfirmedAccounts extends _UnconfirmedAccounts {}
  export class RefreshToken extends _RefreshToken {}
  export class EmailCode extends _EmailCode {}
  export class AccountPlan extends _AccountPlan {}
  export class PlanInvitation extends _PlanInvitation {}
  export class PlanInvitationUse extends _PlanInvitationUse {}
  export class PlanRequest extends _PlanRequest {}
  export class BusinessRequest extends _BusinessRequest {}
  export class Feedback extends _Feedback {}

  export const extraModels = [
    UserRelations,
    PhotoRelations,
    OrganizationRelations,
    HandleRelations,
    OrganizationBrandRelations,
    ClientNameRelations,
    EmployeeRelations,
    EmployeeSkillRelations,
    OrganizationManagerRelations,
    UserPreferencesRelations,
    PersonSkillRelations,
    ExperienceRelations,
    SkillGroupRelations,
    SkillInGroupRelations,
    UsageCounterRelations,
    SiteCountRelations,
    ProfileDataRelations,
    ProfileRevisionRelations,
    ProfileDraftRelations,
    NotificationRelations,
    ResumeLinkRelations,
    OfferRelations,
    OfferPersonRelations,
    PageTicketRelations,
    JobRelations,
    VacancyRelations,
    VacancyProfileRelations,
    AccountRelations,
    CompanyInvitationRelations,
    UnconfirmedAccountsRelations,
    RefreshTokenRelations,
    EmailCodeRelations,
    AccountPlanRelations,
    PlanInvitationRelations,
    PlanInvitationUseRelations,
    PlanRequestRelations,
    BusinessRequestRelations,
    FeedbackRelations,
    User,
    Photo,
    Organization,
    Handle,
    OrganizationBrand,
    ClientName,
    Employee,
    EmployeeSkill,
    OrganizationManager,
    UserPreferences,
    PersonSkill,
    Experience,
    SkillGroup,
    SkillInGroup,
    UsageCounter,
    SiteCount,
    ProfileData,
    ProfileRevision,
    ProfileDraft,
    Notification,
    ResumeLink,
    Offer,
    OfferPerson,
    PageTicket,
    Job,
    Vacancy,
    VacancyProfile,
    Account,
    CompanyInvitation,
    UnconfirmedAccounts,
    RefreshToken,
    EmailCode,
    AccountPlan,
    PlanInvitation,
    PlanInvitationUse,
    PlanRequest,
    BusinessRequest,
    Feedback,
  ];
}
