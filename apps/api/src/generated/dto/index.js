import { ProfileData as _ProfileData } from './profile_data';
import { Template as _Template } from './template';
export var PrismaModel;
(function (PrismaModel) {
    class ProfileData extends _ProfileData {
    }
    PrismaModel.ProfileData = ProfileData;
    class Template extends _Template {
    }
    PrismaModel.Template = Template;
    PrismaModel.extraModels = [ProfileData, Template];
})(PrismaModel || (PrismaModel = {}));
