-- Vacancies a person had edits or letters made for. New tables and an empty column only, so the release before this one goes on without them.
-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "vacancyId" TEXT;

-- CreateTable
CREATE TABLE "Vacancy" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "usedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vacancy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VacancyProfile" (
    "vacancyId" TEXT NOT NULL,
    "profileDataId" TEXT NOT NULL,
    "savedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VacancyProfile_pkey" PRIMARY KEY ("vacancyId","profileDataId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Vacancy_userId_hash_key" ON "Vacancy"("userId", "hash");

-- CreateIndex
CREATE INDEX "Vacancy_userId_usedAt_id_idx" ON "Vacancy"("userId", "usedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "VacancyProfile_profileDataId_idx" ON "VacancyProfile"("profileDataId");

-- CreateIndex
CREATE INDEX "Job_vacancyId_idx" ON "Job"("vacancyId");

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "Vacancy"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vacancy" ADD CONSTRAINT "Vacancy_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VacancyProfile" ADD CONSTRAINT "VacancyProfile_vacancyId_fkey" FOREIGN KEY ("vacancyId") REFERENCES "Vacancy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VacancyProfile" ADD CONSTRAINT "VacancyProfile_profileDataId_fkey" FOREIGN KEY ("profileDataId") REFERENCES "ProfileData"("id") ON DELETE CASCADE ON UPDATE CASCADE;
