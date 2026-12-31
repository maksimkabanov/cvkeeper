-- Levels of the skills of employees. A new table only, so the release before this one goes on without it.
-- CreateTable
CREATE TABLE "EmployeeSkill" (
    "employeeId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "level" INTEGER,
    "proposedLevel" INTEGER,

    CONSTRAINT "EmployeeSkill_pkey" PRIMARY KEY ("employeeId","key")
);

-- AddForeignKey
ALTER TABLE "EmployeeSkill" ADD CONSTRAINT "EmployeeSkill_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
