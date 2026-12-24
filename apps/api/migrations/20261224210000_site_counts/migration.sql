-- CreateTable
CREATE TABLE "SiteCount" (
    "day" DATE NOT NULL,
    "event" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT '',
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SiteCount_pkey" PRIMARY KEY ("day","event","source")
);
