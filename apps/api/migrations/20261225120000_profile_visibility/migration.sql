-- CreateEnum
CREATE TYPE "ProfileVisibility" AS ENUM ('INTERNAL', 'SHARED_WITH_EMPLOYEE');

-- AlterTable
ALTER TABLE "ProfileData" ADD COLUMN     "visibility" "ProfileVisibility" NOT NULL DEFAULT 'INTERNAL';

