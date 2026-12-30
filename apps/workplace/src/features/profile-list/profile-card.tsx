import { Link } from "react-router";
import { ActionIcon, Anchor, Avatar, Button, Card, Group, Menu, Text } from "@mantine/core";
import {
  Copy,
  Eye,
  FileDown,
  FileText,
  Mail,
  MoreHorizontal,
  Pencil,
  Printer,
  Share2,
  Sparkles,
  Star,
  Trash2,
  UserPlus,
} from "lucide-react";
import { reviewPath } from "../company/revision-notice";
import { ProfileHeading } from "../profile-data/components/profile-heading";
import { useProfileT } from "../profile-data/i18n";
import { profileTeaser } from "../profile-data/model/summary";
import { useJsonTools } from "../profile-json/use-json-tools";
import type { ProfileDataSummary } from "../profile-data/model/types";
import { SharedMark } from "../resume-links/components/shared-mark";
import { useWaitingResults } from "../waiting-results/waiting-results-context";

/** Tapped often on a phone. */
const TOUCH = "pointer-coarse:h-10";

/** A profile in the list, with what can be done with it. */
export function ProfileCard({
  profile,
  onOpen,
  onPrint,
  pdf,
  onExport,
  onPropose,
  onTailor,
  onMain,
  edit,
}: {
  profile: ProfileDataSummary;
  onOpen: () => void;
  onPrint: () => void;
  /** The PDF at once, for who has the editor to see it first; others look at it in the dialog. */
  pdf?: { onDownload: () => void; loading: boolean; disabled: boolean };
  /** As JSON, for who has the tools for it. */
  onExport?: () => void;
  /** For an employee the company lets propose changes. */
  onPropose?: () => void;
  /** Left out while tailoring is switched off, or not offered to an employee. */
  onTailor?: () => void;
  /** Marks it as main or takes that back, for managers of a company. */
  onMain?: () => void;
  /** Left out for who may only read it. */
  edit?: {
    onShare: () => void;
    onRename: () => void;
    onDuplicate: () => void;
    onDelete: () => void;
    /** Makes an employee of whom it names; left out when it has one. */
    onEmployee?: () => void;
    /** Asks what its employee may do with it; left out when it is of nobody. */
    onSharing?: () => void;
  };
}) {
  const { tr, locale } = useProfileT();
  const jsonTools = useJsonTools();
  const teaser = profileTeaser(profile);
  const { results } = useWaitingResults();
  const editsReady = results?.tailorings.some(({ status, profile: { id } }) => status === "DONE" && id === profile.id);
  const visible = profile.visibility === "SHARED_WITH_EMPLOYEE";
  const proposes = profile.employeeAccess === "EDIT";
  const updated = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(profile.updatedAt));

  return (
    <Card withBorder radius="lg" padding="lg" className="transition-shadow hover:shadow-md">
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
        >
          {profile.imageUrl ? (
            <Avatar src={profile.imageUrl} size={44} radius="md" className="shrink-0" />
          ) : (
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText className="size-5" />
            </div>
          )}
          <ProfileHeading profile={profile} size="lg" />
        </button>
        {profile.isShared && <SharedMark profileId={profile.id} />}
        {onMain && (
          <ActionIcon
            variant="subtle"
            color="gray"
            onClick={onMain}
            aria-pressed={profile.isMain}
            aria-label={tr("company.main.mark")}
            title={tr(`company.main.${profile.isMain ? "remove" : "add"}`)}
            className="shrink-0 pointer-coarse:-m-1.5 pointer-coarse:size-10"
          >
            <Star size={18} className={profile.isMain ? "fill-amber-400 text-amber-600" : undefined} />
          </ActionIcon>
        )}
        {(edit || onPropose || onExport) && <Menu position="bottom-end" withinPortal shadow="md">
          <Menu.Target>
            <ActionIcon
              variant="subtle"
              color="gray"
              aria-label={tr("profiles.actions")}
              className="pointer-coarse:-m-1.5 pointer-coarse:size-10"
            >
              <MoreHorizontal size={18} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            {edit && (
              <>
                <Menu.Item leftSection={<Pencil size={14} />} onClick={edit.onRename}>
                  {tr("profiles.rename")}
                </Menu.Item>
                <Menu.Item leftSection={<Copy size={14} />} onClick={edit.onDuplicate}>
                  {tr("profiles.duplicate")}
                </Menu.Item>
              </>
            )}
            {onPropose && (
              <Menu.Item leftSection={<Pencil size={14} />} onClick={onPropose}>
                {tr("company.propose.open")}
              </Menu.Item>
            )}
            {onExport && jsonTools && <jsonTools.ExportItem onClick={onExport} />}
            {edit && (
              <>
                <Menu.Item leftSection={<Share2 size={14} />} onClick={edit.onShare}>
                  {tr("share.action")}
                </Menu.Item>
                {edit.onEmployee && (
                  <Menu.Item leftSection={<UserPlus size={14} />} onClick={edit.onEmployee}>
                    {tr("company.fromProfile.open")}
                  </Menu.Item>
                )}
                {edit.onSharing && (
                  <Menu.Item leftSection={<Eye size={14} />} onClick={edit.onSharing} maw={320} className="wrap-anywhere">
                    {tr("company.sharing.open", { name: profile.employee?.fullName ?? "" })}
                  </Menu.Item>
                )}
              </>
            )}
            {onTailor && edit && (
              <Menu.Item leftSection={<Mail size={14} />} component={Link} to={`/profiles/${profile.id}/letter`}>
                {tr("letter.title")}
              </Menu.Item>
            )}
            {edit && (
              <>
                <Menu.Divider />
                <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={edit.onDelete}>
                  {tr("profiles.delete")}
                </Menu.Item>
              </>
            )}
          </Menu.Dropdown>
        </Menu>}
      </Group>

      <Text size="sm" mt="md" lineClamp={2} c={teaser ? undefined : "dimmed"} className="wrap-anywhere">
        {teaser ?? tr("profiles.noSummary")}
      </Text>
      <Group justify="space-between" gap="sm" mt="auto" pt="sm">
        <div className="min-w-0">
          {onTailor && editsReady && (
            <Anchor component={Link} to={`/profiles/${profile.id}/tailor`} size="sm" fw={600} className="block pointer-coarse:py-2">
              {tr("waitingResults.mark")}
            </Anchor>
          )}
          {edit?.onSharing && profile.hasRevision && (
            <Anchor component={Link} to={reviewPath(profile.id)} size="sm" fw={600} className="pointer-coarse:py-2">
              {tr("company.revision.mark")}
            </Anchor>
          )}
          {edit && visible && (
            <Text size="xs" className="flex items-center gap-1">
              <Eye size={12} aria-hidden className="shrink-0" />
              {tr(`company.sharing.${proposes ? "markProposes" : "mark"}`)}
            </Text>
          )}
          {!edit && profile.hasRevision && <Text size="xs">{tr("company.propose.waiting")}</Text>}
          <Text size="xs" c="dimmed">
            {tr("profiles.updated", { date: updated })}
          </Text>
        </div>
        <Group gap="xs" wrap="nowrap" className="shrink-0">
          {onTailor && (
            <Button
              size="xs"
              variant="light"
              leftSection={<Sparkles size={14} />}
              onClick={onTailor}
              aria-label={tr("tailor.title")}
              className={TOUCH}
            >
              {tr("tailor.short")}
            </Button>
          )}
          {pdf ? (
            <Button
              size="xs"
              variant="default"
              leftSection={<FileDown size={14} />}
              onClick={pdf.onDownload}
              loading={pdf.loading}
              disabled={pdf.disabled}
              className={TOUCH}
            >
              {tr("resumeEditor.downloadPdf")}
            </Button>
          ) : (
            <Button size="xs" variant="default" leftSection={<Printer size={14} />} onClick={onPrint} className={TOUCH}>
              {tr("print.open")}
            </Button>
          )}
        </Group>
      </Group>
    </Card>
  );
}
