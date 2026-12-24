-- AlterTable
ALTER TABLE "ResumeLink" ADD COLUMN     "alias" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "anonymous" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "OrganizationBrand" (
    "organizationId" TEXT NOT NULL,
    "logo" TEXT,
    "website" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "OrganizationBrand_pkey" PRIMARY KEY ("organizationId")
);

-- CreateTable
CREATE TABLE "ClientName" (
    "organizationId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shownAs" TEXT NOT NULL,

    CONSTRAINT "ClientName_pkey" PRIMARY KEY ("organizationId","key")
);

-- AddForeignKey
ALTER TABLE "OrganizationBrand" ADD CONSTRAINT "OrganizationBrand_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientName" ADD CONSTRAINT "ClientName_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
