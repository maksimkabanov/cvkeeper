-- AlterTable
ALTER TABLE "Job" ADD COLUMN     "offerPersonId" TEXT;

-- AlterTable
ALTER TABLE "PageTicket" ADD COLUMN     "offerPersonId" TEXT,
ALTER COLUMN "linkId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Job_offerPersonId_idx" ON "Job"("offerPersonId");

-- CreateIndex
CREATE INDEX "PageTicket_offerPersonId_idx" ON "PageTicket"("offerPersonId");

-- AddForeignKey
ALTER TABLE "PageTicket" ADD CONSTRAINT "PageTicket_offerPersonId_fkey" FOREIGN KEY ("offerPersonId") REFERENCES "OfferPerson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_offerPersonId_fkey" FOREIGN KEY ("offerPersonId") REFERENCES "OfferPerson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

