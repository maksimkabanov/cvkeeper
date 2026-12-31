import { useEffect, useState } from "react";
import { Alert, Button, Group, Paper, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { Link2, Plus } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { ResumeLinksService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { PageLoader } from "../../../components/page-loader";
import { CheckNames } from "../../company/client-names";
import { useCompany } from "../../company/use-company";
import { LoadMore } from "../../lists/load-more";
import { useProfileT } from "../../profile-data/i18n";
import { useTemplateChoice } from "../../resumes/components/use-template-choice";
import { photoProblem } from "../../resumes/model/photo-problem";
import { shareProblemOf, type LinkOptions, type Look, type ResumeLink } from "../api";
import type { ShareRequest } from "../links-context";
import { useLinkChanges, useLinksOf } from "../links-queries";
import { ChangeLookButton } from "./change-look-button";
import { LinkCard } from "./link-card";
import { LinkOptionsFields } from "./link-options";
import { useSavedProfile } from "./use-saved-profile";

/** As the api has it for a link made without them. */
const NEW_LINK: LinkOptions = { access: "ANYONE", hidden: ["phone", "references"], anonymous: false, alias: "" };

/** The links of one profile and the form of a new one. It looks as the page of the profile, unless they choose otherwise. */
export function ShareLinks(request: ShareRequest) {
  const { profileId } = request;
  const { tr } = useProfileT();
  const list = useLinksOf(profileId);
  const { mark } = useLinkChanges();
  const { items, loading } = list;
  const shared = items && !loading ? items.length > 0 : undefined;
  useEffect(() => {
    if (shared !== undefined) mark(profileId, shared);
  }, [shared, mark, profileId]);

  if (!items) {
    return list.failed ? <LoadFailed title={tr("share.loadFailed")} onRetry={list.reload} /> : <PageLoader />;
  }
  return <LoadedLinks {...request} list={list} links={items} />;
}

function LoadedLinks({
  profileId,
  unsaved = false,
  anonymous,
  list,
  links,
}: ShareRequest & { list: ReturnType<typeof useLinksOf>; links: ResumeLink[] }) {
  const { tr, locale } = useProfileT();
  const { blocked, handleName, hasMore, loading, loadMore } = list;
  const { added, changed, removed, reload } = useLinkChanges();
  const { chosen, failed, retry } = useTemplateChoice();
  const [options, setOptions] = useState<LinkOptions>(() =>
    anonymous ? { ...NEW_LINK, ...anonymous, anonymous: true } : NEW_LINK,
  );
  const { manages: mayAnonymize } = useCompany();
  const [picked, setPicked] = useState<Look>();
  const look = picked ?? chosen?.request;
  const saved = useSavedProfile(profileId);
  const photoIn = (shown: Look | undefined) =>
    chosen && shown && photoProblem(chosen.templates, shown, saved.content?.basics?.image);
  const [adding, setAdding] = useState(anonymous !== undefined);
  const [limit, setLimit] = useState<number>();

  const nameOf = (templateId: string) =>
    chosen?.templates.find(({ id }) => id === templateId)?.locales[locale].name ?? templateId;

  const { mutate: create, isPending: creating } = useMutation({
    mutationFn: (shown: Look) =>
      ResumeLinksService.resumeLinksControllerCreate({
        profileDataId: profileId,
        ...shown,
        followsProfile: picked === undefined,
        ...options,
      }),
    onMutate: () => setLimit(undefined),
    onSuccess: (link) => {
      added(link);
      setAdding(false);
      setOptions(NEW_LINK);
      setPicked(undefined);
    },
    onError: (error) => {
      const problem = shareProblemOf(error);
      if (problem === "blocked") reload();
      else if (problem) setLimit(problem.limit);
      else notifications.show({ color: "red", message: tr("share.createFailed") });
    },
  });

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
          handleName={handleName}
          mayAnonymize={mayAnonymize}
          photo={photoIn(link)}
          templateName={nameOf(link.templateId)}
          onChange={changed}
          onDeleted={() => removed(link.id)}
          onStale={reload}
        />
      ))}
      <LoadMore hasMore={hasMore} loading={loading} failed={list.failed} onLoadMore={loadMore} />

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
              mayAnonymize={mayAnonymize}
              // The preference `print` is only what the link falls back on: it follows the look of the profile
              photo={photoIn(picked ?? (saved.look ? { templateId: "", ...saved.look } : look))}
              onChange={(change) => setOptions((current) => ({ ...current, ...change }))}
            />
            {look && (
              <Group gap="xs">
                <Text size="sm" c="dimmed">
                  {picked ? tr("share.template", { template: nameOf(look.templateId) }) : tr("share.follows")}
                </Text>
                <ChangeLookButton
                  profileId={profileId}
                  options={options}
                  look={look}
                  follows={picked === undefined}
                  disabled={creating}
                  onApply={setPicked}
                />
                {picked && (
                  <Button size="xs" variant="subtle" disabled={creating} onClick={() => setPicked(undefined)}>
                    {tr("share.follow")}
                  </Button>
                )}
              </Group>
            )}
            {options.anonymous && <CheckNames />}
            {limit !== undefined && <Alert color="yellow">{tr("share.limit", { limit })}</Alert>}
            <Group>
              <Button
                leftSection={<Link2 size={16} />}
                loading={creating}
                disabled={!look}
                onClick={() => look && create(look)}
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
