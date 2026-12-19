-- A deleted account keeps its row, marked and without its personal data
ALTER TABLE "User" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "emailHash" TEXT,
ADD COLUMN     "limitsId" TEXT,
ALTER COLUMN "email" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "User_emailHash_idx" ON "User"("emailHash");
