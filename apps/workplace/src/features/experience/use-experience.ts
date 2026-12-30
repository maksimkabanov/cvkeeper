import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { ExperienceService } from "@repo/api-client";
import { useAuth } from "../../components/auth-guard";
import { statusOf, validationMessages } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { sameJson, setAt } from "../profile-data/model/document";
import { keptDraft } from "../profile-data/model/draft";
import { linkProjects } from "../profile-data/model/employer-projects";
import type { JsonResume, Path } from "../profile-data/model/types";
import { useDraft } from "../profile-data/use-draft";
import { toStore } from "../profile-editor/snapshot";

type Stored = {
  content: JsonResume;
  /** Empty until the first save. */
  version: string;
};

/** In place of the id of a profile: the draft of the tab is of one or the other. */
const DRAFT_ID = "experience";

const load = async (): Promise<Stored> => {
  const { content, updatedAt } = await ExperienceService.experienceControllerFind();
  // Entries saved without ids get them here, once: the form knows them by these
  return { content: linkProjects(content as JsonResume).content, version: updatedAt ?? "" };
};

/** The history of the person in the form: as it is stored, as it is on the screen, and the way between the two. */
export function useExperience() {
  const { tr } = useProfileT();
  const { accountId } = useAuth();
  const [stored, setStored] = useState<Stored>();
  const [failed, setFailed] = useState(false);
  const [content, setContent] = useState<JsonResume>({});
  /** The version the changes are made to: the api refuses to save them over another one. */
  const [base, setBase] = useState("");
  /** Changes when the document is replaced as a whole, to start the form over. */
  const [formVersion, setFormVersion] = useState(0);
  /** What a refused save did not know about, while the person decides. */
  const [conflict, setConflict] = useState<Stored>();

  const replace = useCallback((next: JsonResume) => {
    setContent(next);
    setFormVersion((version) => version + 1);
  }, []);
  const accept = useCallback(
    (next: Stored) => {
      setStored(next);
      setBase(next.version);
      replace(next.content);
    },
    [replace],
  );

  const latestTr = useRef(tr);
  useEffect(() => {
    latestTr.current = tr;
  });
  const start = useCallback(async () => {
    setFailed(false);
    try {
      const loaded = await load();
      const draft = keptDraft(accountId, DRAFT_ID);
      accept(loaded);
      if (!draft || sameJson(toStore(draft.content), toStore(loaded.content))) return;
      setBase(draft.updatedAt);
      replace(draft.content);
      notifications.show({ color: "blue", message: latestTr.current("profileEditor.draftRestored") });
    } catch {
      setFailed(true);
    }
  }, [accountId, accept, replace]);
  useEffect(() => void start(), [start]);

  const dirty = useMemo(
    () => stored !== undefined && !sameJson(toStore(content), toStore(stored.content)),
    [stored, content],
  );
  const draft = useMemo(() => {
    if (!stored) return undefined;
    if (!dirty) return null;
    return { accountId, profileId: DRAFT_ID, updatedAt: base, title: "", project: "", employeeId: null, content };
  }, [stored, dirty, accountId, base, content]);
  useDraft(draft);

  /** What is typed while the request runs stays, as an unsaved change. */
  const { mutate: saveOver, isPending: saving } = useMutation({
    /** Resolves to nothing when somebody else has saved another text: the person decides. */
    mutationFn: async (version: string): Promise<Stored | undefined> => {
      const sent = toStore(content);
      try {
        const { updatedAt } = await ExperienceService.experienceControllerSave({
          content: sent,
          updatedAt: version || undefined,
        });
        return { content: sent, version: updatedAt ?? "" };
      } catch (error) {
        const newer = statusOf(error) === 409 ? await load().catch(() => undefined) : undefined;
        if (!newer) throw error;
        // The stored text may be this very one: an earlier save whose answer got lost
        if (sameJson(toStore(newer.content), sent)) return newer;
        setConflict(newer);
        return undefined;
      }
    },
    onSuccess: (next) => {
      if (!next) return;
      setStored(next);
      setBase(next.version);
      notifications.show({ color: "green", message: tr("profileEditor.saved") });
    },
    onError: (error) => {
      const message = validationMessages(error).join("\n") || tr("profileEditor.saveFailed");
      notifications.show({ color: "red", message });
    },
  });

  return {
    ready: stored !== undefined,
    failed,
    reload: () => void start(),
    /** Nothing was ever saved. */
    isNew: stored?.version === "",
    content,
    replace,
    update: useCallback((edit: (content: JsonResume) => JsonResume) => setContent((current) => edit(current)), []),
    change: useCallback((path: Path, value: unknown) => setContent((current) => setAt(current, path, value)), []),
    formVersion,
    dirty,
    saving,
    save: () => saveOver(base),
    discard: () => stored && accept(stored),
    conflict: conflict && {
      storedAt: conflict.version,
      load: () => {
        accept(conflict);
        setConflict(undefined);
      },
      overwrite: () => {
        setConflict(undefined);
        // The version the dialog showed: one saved after it is a conflict again
        saveOver(conflict.version);
      },
      close: () => setConflict(undefined),
    },
  };
}
