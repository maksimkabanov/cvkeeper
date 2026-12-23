-- CreateTable
CREATE TABLE "PageTicket" (
    "id" TEXT NOT NULL,
    "linkId" TEXT NOT NULL,
    "page" TEXT NOT NULL,
    "request" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "keptUntil" TIMESTAMP(3) NOT NULL,
    "lockedUntil" TIMESTAMP(3),

    CONSTRAINT "PageTicket_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PageTicket_createdAt_id_idx" ON "PageTicket"("createdAt", "id");

-- CreateIndex
CREATE INDEX "PageTicket_linkId_idx" ON "PageTicket"("linkId");

-- AddForeignKey
ALTER TABLE "PageTicket" ADD CONSTRAINT "PageTicket_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "ResumeLink"("id") ON DELETE CASCADE ON UPDATE CASCADE;

