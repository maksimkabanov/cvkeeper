-- DropForeignKey
ALTER TABLE "Resume" DROP CONSTRAINT "Resume_profileDataId_fkey";

-- AddForeignKey
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;

