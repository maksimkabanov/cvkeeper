"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrismaModel = void 0;
const profile_data_1 = require("./profile_data");
const template_1 = require("./template");
var PrismaModel;
(function (PrismaModel) {
    class ProfileData extends profile_data_1.ProfileData {
    }
    PrismaModel.ProfileData = ProfileData;
    class Template extends template_1.Template {
    }
    PrismaModel.Template = Template;
    PrismaModel.extraModels = [ProfileData, Template];
})(PrismaModel || (exports.PrismaModel = PrismaModel = {}));
