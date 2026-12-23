import { useState } from "react";
import { Alert, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { Link2, Plus } from "lucide-react";
import { ResumeLinksService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { useTemplateChoice } from "../../resumes/components/use-template-choice";
import { shareProblemOf, type LinkOptions, type ResumeLink } from "../api";
import { LinkCard } from "./link-card";
import { LinkOptionsFields } from "./link-options";

/** As the api has it for a link made without them. */
const NEW_LINK: LinkOptions = { access: "ANYONE", hidden: ["phone", "references"] };

/** The links of one profile and the form of a new one. It looks as the user printed last. */
export function ShareLinks({
  profileId,
  unsaved = false,
  links,
  blocked,
  onChange,
  onStale,
}: {
  profileId: string;
  unsaved?: boolean;
  links: ResumeLink[];
  blocked: boolean;
  onChange: (change: (items: ResumeLink[]) => ResumeLink[]) => void;
  /** What is shown is not what the server has. */
  onStale: () => void;
}) {
  const { tr, locale } = useProfileT();
  const { chosen, failed, retry } = useTemplateChoice();
  const [options, setOptions] = useState(NEW_LINK);
  const [adding, setAdding] = useState(false);
  const [creating, setCreating] = useState(false);
  const [limit, setLimit] = useState<number>();

  const nameOf = (templateId: string) =>
    chosen?.templates.find(({ id }) => id === templateId)?.locales[locale].name ?? templateId;

  const create = async () => {
    if (!chosen) return;
    setCreating(true);
    setLimit(undefined);
    try {
      const link = await ResumeLinksService.resumeLinksControllerCreate({
        profileDataId: profileId,
        ...chosen.request,
        ...options,
      });
      onChange((items) => [link, ...items]);
      setAdding(false);
      setOptions(NEW_LINK);
    } catch (error) {
      const problem = shareProblemOf(error);
      if (problem === "blocked") onStale();
      else if (problem) setLimit(problem.limit);
      else notifications.show({ color: "red", message: tr("share.createFailed") });
    } finally {
      setCreating(false);
    }
  };

  return (
    <Stack gap="md">
      {blocked && (
        <Alert color="red" title={tr("share.blocked.title")}>
          {tr("share.blocked.text")}
        </Alert>
      )}
      <Text size="sm">{tr("share.intro")}</Text>
      {unsaved && <Alert color="yellow">{tr("share.unsaved")}</Alert>}

      {links.map((link) => (
        <LinkCard
          key={link.id}
          link={link}
          templateName={nameOf(link.templateId)}
          look={chosen?.request}
          onChange={(changed) =>
            onChange((items) => items.map((item) => (item.id === changed.id ? changed : item)))
          }
          onDeleted={() => onChange((items) => items.filter(({ id }) => id !== link.id))}
          onStale={onStale}
        />
      ))}

      {blocked ? null : links.length > 0 && !adding ? (
        <Button
          variant="subtle"
          leftSection={<Plus size={16} />}
          onClick={() => setAdding(true)}
          className="self-start"
        >
          {tr("share.another")}
        </Button>
      ) : failed ? (
        <Alert color="red" title={tr("templates.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={retry}>
            {tr("templates.retry")}
          </Button>
        </Alert>
      ) : (
        <Paper withBorder radius="lg" p="md">
          <Stack gap="md">
            <LinkOptionsFields
              value={options}
              disabled={creating}
              onChange={(change) => setOptions((current) => ({ ...current, ...change }))}
            />
            {chosen && (
              <Text size="sm" c="dimmed">
                {tr("share.look", { template: nameOf(chosen.template.id) })}
              </Text>
            )}
            {limit !== undefined && <Alert color="yellow">{tr("share.limit", { limit })}</Alert>}
            <Group>
              <Button
                leftSection={<Link2 size={16} />}
                loading={creating}
                disabled={!chosen}
                onClick={() => void create()}
              >
                {tr("share.create")}
              </Button>
              {adding && (
                <Button variant="default" onClick={() => setAdding(false)}>
                  {tr("profiles.cancel")}
                </Button>
              )}
            </Group>
          </Stack>
        </Paper>
      )}
    </Stack>
  );
}
