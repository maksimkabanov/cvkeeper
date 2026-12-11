import { OrganizationRelations as _OrganizationRelations } from './organization_relations';
import { MembershipRelations as _MembershipRelations } from './membership_relations';
import { ProfileDataRelations as _ProfileDataRelations } from './profile_data_relations';
import { TemplateRelations as _TemplateRelations } from './template_relations';
import { Organization as _Organization } from './organization';
import { Membership as _Membership } from './membership';
import { ProfileData as _ProfileData } from './profile_data';
import { Template as _Template } from './template';

export namespace PrismaModel {
  export class OrganizationRelations extends _OrganizationRelations {}
  export class MembershipRelations extends _MembershipRelations {}
  export class ProfileDataRelations extends _ProfileDataRelations {}
  export class TemplateRelations extends _TemplateRelations {}
  export class Organization extends _Organization {}
  export class Membership extends _Membership {}
  export class ProfileData extends _ProfileData {}
  export class Template extends _Template {}

  export const extraModels = [
    OrganizationRelations,
    MembershipRelations,
    ProfileDataRelations,
    TemplateRelations,
    Organization,
    Membership,
    ProfileData,
    Template,
  ];
}
