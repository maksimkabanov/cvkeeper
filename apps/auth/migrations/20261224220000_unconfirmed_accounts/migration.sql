-- CreateTable
CREATE TABLE "UnconfirmedAccounts" (
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "UnconfirmedAccounts_pkey" PRIMARY KEY ("day")
);
