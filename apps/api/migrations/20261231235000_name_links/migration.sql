-- Names of links in their addresses. A new table and empty columns only, so the release before this one goes on without them.
-- AlterTable
ALTER TABLE "ResumeLink" ADD COLUMN     "handleName" TEXT,
ADD COLUMN     "name" TEXT;

-- CreateTable
CREATE TABLE "Handle" (
    "name" TEXT NOT NULL,
    "userId" TEXT,
    "organizationId" TEXT,

    CONSTRAINT "Handle_pkey" PRIMARY KEY ("name")
);

-- CreateIndex
CREATE UNIQUE INDEX "Handle_userId_key" ON "Handle"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Handle_organizationId_key" ON "Handle"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "ResumeLink_handleName_name_key" ON "ResumeLink"("handleName", "name");

-- AddForeignKey
ALTER TABLE "Handle" ADD CONSTRAINT "Handle_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Handle" ADD CONSTRAINT "Handle_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResumeLink" ADD CONSTRAINT "ResumeLink_handleName_fkey" FOREIGN KEY ("handleName") REFERENCES "Handle"("name") ON DELETE SET NULL ON UPDATE CASCADE;

