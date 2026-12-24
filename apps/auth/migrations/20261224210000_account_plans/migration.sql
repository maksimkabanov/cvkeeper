-- CreateTable
CREATE TABLE "AccountPlan" (
    "limitsId" TEXT NOT NULL,
    "plan" "PlanCode" NOT NULL,
    "endsAt" TIMESTAMP(3),

    CONSTRAINT "AccountPlan_pkey" PRIMARY KEY ("limitsId","plan")
);

-- CreateTable
CREATE TABLE "AccountPlansOrder" (
    "limitsId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "AccountPlansOrder_pkey" PRIMARY KEY ("limitsId")
);

-- CreateIndex
CREATE INDEX "AccountPlansOrder_confirmed_idx" ON "AccountPlansOrder"("confirmed");
