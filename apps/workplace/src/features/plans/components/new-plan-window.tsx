import { useNavigate } from "react-router-dom";
import { Button, Group, List, Stack, Text, ThemeIcon } from "@mantine/core";
import { Check, Gift } from "lucide-react";
import { Modal } from "../../windows/windows";
import { useProfileT } from "../../profile-data/i18n";
import { isCompanyPlan } from "../model/company-plans";
import { invitationFeatures } from "../model/invitation";
import type { ShownPlan } from "../model/new-plan";

/** What the person was given: until when, and what it lets them do today. */
export function NewPlanWindow({
  plan: { plan, endsAt, after, next },
  opened,
  onClose,
}: {
  plan: ShownPlan;
  opened: boolean;
  onClose: () => void;
}) {
  const { tr, locale } = useProfileT();
  const navigate = useNavigate();
  const name = tr(`plans.${plan}.name`);
  const dateOf = (at: string) => new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(at));
  const date = endsAt && dateOf(endsAt);
  const nextName = next && tr(`plans.${next.plan}.name`);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      radius="lg"
      title={
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon size={44} radius="xl" variant="light" color="green" aria-hidden>
            <Gift size={22} />
          </ThemeIcon>
          <Text component="span" size="xl" fw={700}>
            {tr("plans.given.title", { plan: name })}
          </Text>
        </Group>
      }
      closeButtonProps={{ "aria-label": tr("plans.close") }}
    >
      <Stack gap="md">
        <Text fw={600}>{date ? tr("plans.given.until", { date }) : tr("plans.given.endless")}</Text>
        {after && <Text size="sm">{tr("plans.given.after", { plan: tr(`plans.${after}.name`) })}</Text>}
        {isCompanyPlan(plan) && <Text size="sm">{tr("plans.given.company")}</Text>}
        <List size="sm" spacing="xs" center icon={<Check size={16} aria-hidden />}>
          {invitationFeatures(plan, locale).map(({ key, values }) => (
            <List.Item key={key}>{tr(key, values)}</List.Item>
          ))}
        </List>
        {date && !after && (
          <Text size="sm" c="dimmed">
            {!next
              ? tr("plans.invitation.free")
              : tr("plans.next", {
                  plan: next.endsAt ? tr("plans.until", { plan: nextName!, date: dateOf(next.endsAt) }) : nextName!,
                })}
          </Text>
        )}
        <Group justify="flex-end">
          <Button
            variant="default"
            onClick={() => {
              onClose();
              navigate("/account");
            }}
          >
            {tr("plans.given.details")}
          </Button>
          <Button data-autofocus onClick={onClose}>
            {tr("plans.given.start")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
