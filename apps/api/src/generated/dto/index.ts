import { OrganizationRelations as _OrganizationRelations } from './organization_relations';
import { MembershipRelations as _MembershipRelations } from './membership_relations';
import { DeletedUserRelations as _DeletedUserRelations } from './deleted_user_relations';
import { ProfileDataRelations as _ProfileDataRelations } from './profile_data_relations';
import { ResumeRelations as _ResumeRelations } from './resume_relations';
import { Organization as _Organization } from './organization';
import { Membership as _Membership } from './membership';
import { DeletedUser as _DeletedUser } from './deleted_user';
import { ProfileData as _ProfileData } from './profile_data';
import { Resume as _Resume } from './resume';

export namespace PrismaModel {
  export class OrganizationRelations extends _OrganizationRelations {}
  export class MembershipRelations extends _MembershipRelations {}
  export class DeletedUserRelations extends _DeletedUserRelations {}
  export class ProfileDataRelations extends _ProfileDataRelations {}
  export class ResumeRelations extends _ResumeRelations {}
  export class Organization extends _Organization {}
  export class Membership extends _Membership {}
  export class DeletedUser extends _DeletedUser {}
  export class ProfileData extends _ProfileData {}
  export class Resume extends _Resume {}

  export const extraModels = [
    OrganizationRelations,
    MembershipRelations,
    DeletedUserRelations,
    ProfileDataRelations,
    ResumeRelations,
    Organization,
    Membership,
    DeletedUser,
    ProfileData,
    Resume,
  ];
}
