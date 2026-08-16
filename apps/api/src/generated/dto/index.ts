import { ProfileData as _ProfileData } from './profile_data';
import { Template as _Template } from './template';

export namespace PrismaModel {
  export class ProfileData extends _ProfileData {}
  export class Template extends _Template {}

  export const extraModels = [ProfileData, Template];
}
