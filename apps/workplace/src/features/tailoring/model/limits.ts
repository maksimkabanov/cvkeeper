import { requestSchema } from "../../profile-data/model/schema";

const properties = requestSchema("CreateTailoringDto").properties ?? {};

export const vacancySchema = properties.vacancy ?? {};
export const wishesSchema = properties.wishes ?? {};
