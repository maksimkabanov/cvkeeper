-- The skills of a person with their levels and groups. New tables only, so the release before this one goes on without them.
-- CreateTable
CREATE TABLE "PersonSkill" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" INTEGER,
    "removedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PersonSkill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillGroup" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "formerNames" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "removedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SkillInGroup" (
    "groupId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "SkillInGroup_pkey" PRIMARY KEY ("groupId","skillId")
);

-- CreateIndex
CREATE UNIQUE INDEX "PersonSkill_userId_key_key" ON "PersonSkill"("userId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "SkillGroup_userId_name_key" ON "SkillGroup"("userId", "name");

-- CreateIndex
CREATE INDEX "SkillInGroup_skillId_idx" ON "SkillInGroup"("skillId");

-- AddForeignKey
ALTER TABLE "PersonSkill" ADD CONSTRAINT "PersonSkill_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillGroup" ADD CONSTRAINT "SkillGroup_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillInGroup" ADD CONSTRAINT "SkillInGroup_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "SkillGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillInGroup" ADD CONSTRAINT "SkillInGroup_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "PersonSkill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

