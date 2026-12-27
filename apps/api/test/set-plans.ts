import type { PlanCode } from '../src/generated/client';
import type { PrismaService } from '../src/prisma.service';

/** Gives an account these plans in place of all it had. */
export async function setPlans(
  prisma: PrismaService,
  limitsId: string,
  plans: { plan: PlanCode; endsAt: Date | null }[],
): Promise<void> {
  await prisma.accountPlan.deleteMany({ where: { limitsId } });
  await prisma.accountPlan.createMany({
    data: plans.map((plan) => ({ limitsId, ...plan })),
  });
}
