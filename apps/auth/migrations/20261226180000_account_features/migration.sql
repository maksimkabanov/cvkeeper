-- CreateEnum
CREATE TYPE "Feature" AS ENUM ('PROFILE_JSON');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "features" "Feature"[] DEFAULT ARRAY[]::"Feature"[];

-- Admins had the tools for JSON by their role until now
UPDATE "User" SET "features" = ARRAY['PROFILE_JSON']::"Feature"[] WHERE "role" = 'ADMIN' AND "deletedAt" IS NULL;
