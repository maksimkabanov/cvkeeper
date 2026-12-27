import { Alert, Stack, Text } from "@mantine/core";
import { availableAtText } from "../account/limit-refusal";
import { useProfileT } from "../profile-data/i18n";
import type { InviteProblem } from "./employee-accounts";
import type { useInviting } from "./use-inviting";

/** How far the sending of invitations is, and then what became of them. */
export function InviteResult({ progress, report }: Pick<ReturnType<typeof useInviting>, "progress" | "report">) {
  const { tr, locale } = useProfileT();
  const reasonOf = ({ message, availableAt }: InviteProblem) =>
    tr(message, { date: availableAt ? availableAtText(availableAt, locale) : "" });
  return (
    <Stack gap="sm">
      <Text role="status">
        {progress && tr("company.inviteMany.progress", progress)}
        {report && tr("company.inviteMany.sent", { count: report.sent })}
      </Text>
      {report && report.failed.length > 0 && (
        <Alert color="yellow" title={tr("company.inviteMany.failed", { count: report.failed.length })}>
          <ul className="flex flex-col gap-2">
            {report.failed.map(({ employee, email, problem }) => (
              <li key={employee.id} className="wrap-anywhere">
                <Text size="sm" fw={600}>
                  {employee.fullName} · {email}
                </Text>
                <Text size="sm">{reasonOf(problem)}</Text>
              </li>
            ))}
          </ul>
        </Alert>
      )}
      {report?.left && (
        <Alert color="yellow" title={tr("company.inviteMany.left", { count: report.left.count })}>
          <Text size="sm">{reasonOf(report.left.problem)}</Text>
        </Alert>
      )}
    </Stack>
  );
}
