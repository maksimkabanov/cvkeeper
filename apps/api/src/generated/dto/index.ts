import { UserRelations as _UserRelations } from './user_relations';
import { ProfileDataRelations as _ProfileDataRelations } from './profile_data_relations';
import { ResumeRelations as _ResumeRelations } from './resume_relations';
import { User as _User } from './user';
import { ProfileData as _ProfileData } from './profile_data';
import { Resume as _Resume } from './resume';

export namespace PrismaModel {
  export class UserRelations extends _UserRelations {}
  export class ProfileDataRelations extends _ProfileDataRelations {}
  export class ResumeRelations extends _ResumeRelations {}
  export class User extends _User {}
  export class ProfileData extends _ProfileData {}
  export class Resume extends _Resume {}

  export const extraModels = [
    UserRelations,
    ProfileDataRelations,
    ResumeRelations,
    User,
    ProfileData,
    Resume,
  ];
}
