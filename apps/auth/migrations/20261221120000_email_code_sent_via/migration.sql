-- AlterTable
ALTER TABLE "EmailCode" ADD COLUMN     "sentVia" TEXT NOT NULL DEFAULT 'RESEND';

-- CreateIndex
CREATE INDEX "EmailCode_sentVia_createdAt_idx" ON "EmailCode"("sentVia", "createdAt");
