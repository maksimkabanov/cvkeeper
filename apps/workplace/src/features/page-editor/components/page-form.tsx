import { useEffect, useRef, useState } from "react";
import { Button, Group, Stack, UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Drawer } from "../../windows/windows";
import { TEXT_INPUTS } from "../../profile-data/components/first-input";
import { focusField } from "../../profile-data/components/focus-field";
import { FormTarget, useResumeDocument } from "../../profile-data/components/resume-form";
import { SectionFields, type SectionId } from "../../profile-data/components/sections";
import {
  BASICS_FIELDS,
  LIST_SECTIONS,
  WORK_PROJECT_FIELDS,
} from "../../profile-data/components/sections/definitions";
import { ItemFields } from "../../profile-data/components/sections/item-fields";
import { WorkEntry } from "../../profile-data/components/sections/work-section";
import { useProfileT } from "../../profile-data/i18n";
import { parsePath, pathKey, type Path } from "../../profile-data/model/types";
import { parentOf, type Block } from "../model/target";
import { useBackSteps } from "./use-back-steps";
import { useBlockName } from "./use-block-name";
import { BESIDE, type PageEditing } from "./use-page-editing";

const SUMMARY_FIELDS = BASICS_FIELDS.filter(({ key }) => key === "summary");

/** The form of a block beside the page, or on phones over its lower part. The page goes on taking clicks. */
export function PageForm({ editing, edit, remove, close }: PageEditing) {
  const { tr } = useProfileT();
  const narrow = !useMediaQuery(BESIDE, true, { getInitialValueInEffect: false });
  const { content } = useResumeDocument();
  const nameOf = useBlockName();
  const parent = editing && parentOf(editing.path, content);
  // On phones the form is a screen of its own, so "back" of the browser leaves it, not the profile
  useBackSteps(editing ? 1 : 0, close, narrow);

  return (
    <Drawer
      opened={editing !== undefined}
      onClose={close}
      position={narrow ? "bottom" : "left"}
      size={480}
      title={
        <>
          {/* In the title, which stays in sight however far the form is scrolled */}
          {parent && (
            <UnstyledButton
              onClick={() => edit({ path: parent })}
              aria-label={tr("profileEditor.page.back", { name: nameOf(parent) })}
              className="flex max-w-full items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline pointer-coarse:py-2"
            >
              <ArrowLeft size={12} className="shrink-0" />
              <span className="truncate">{nameOf(parent)}</span>
            </UnstyledButton>
          )}
          {editing && nameOf(editing.path)}
        </>
      }
      closeButtonProps={{ "aria-label": tr("profileEditor.page.done"), size: "lg" }}
      withOverlay={narrow}
      overlayProps={{ backgroundOpacity: 0.1 }}
      lockScroll={narrow}
      // The keyboard goes back through `EntryStops`, as the page may be another one by then
      returnFocus={false}
      shadow="xl"
      // As tall as the fields, so the page stays in sight above them
      styles={narrow ? { content: { height: "auto", maxHeight: "75dvh" } } : undefined}
    >
      {editing && (
        <BlockForm
          // Another field of the same block takes the cursor too
          key={`${editing.path} ${pathKey(editing.focus ?? [])}`}
          block={editing}
          large={narrow}
          onRemove={remove}
          onDone={close}
        />
      )}
    </Drawer>
  );
}

function BlockForm({
  block,
  large,
  onRemove,
  onDone,
}: {
  block: Block;
  /** Buttons for fingers. */
  large: boolean;
  onRemove: (entry: Path) => void;
  onDone: () => void;
}) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const root = useRef<HTMLDivElement>(null);
  const path = parsePath(block.path);
  const isEntry = typeof path[1] === "number";
  const parent = parentOf(block.path, content);
  const [target, setTarget] = useState(block.focus);
  // All of a section opens to be looked through, anything else to be typed into
  const typesAtOnce = path.length > 1 || block.path === "basics";

  useEffect(() => {
    const isItself = target !== undefined && pathKey(target) === block.path;
    if (target && !isItself) {
      if (!focusField(root.current, target)) return;
      setTarget(undefined);
    } else if (typesAtOnce && !root.current?.contains(document.activeElement)) {
      root.current?.querySelector<HTMLElement>(TEXT_INPUTS)?.focus({ preventScroll: true });
    }
    // The button that led here is gone, and the focus with it
    if (document.activeElement === document.body) root.current?.focus({ preventScroll: true });
    // The drawer takes the focus a moment later, and gives it to the field marked so
    const field = document.activeElement;
    if (root.current?.contains(field)) field?.setAttribute("data-autofocus", "");
  }, [target, block.path, typesAtOnce]);

  return (
    <FormTarget target={target} onReached={() => setTarget(undefined)}>
      <Stack gap="md" ref={root} tabIndex={-1} className="outline-none">
        <BlockFields path={path} isOfCompany={parent?.startsWith("work[") === true} />
        <Group justify="space-between" gap="xs">
          {isEntry ? (
            <Button
              variant="subtle"
              color="red"
              size={large ? "md" : "xs"}
              leftSection={<Trash2 size={15} />}
              onClick={() => onRemove(path)}
            >
              {tr("profileEditor.array.remove")}
            </Button>
          ) : (
            <span />
          )}
          <Button size={large ? "md" : "xs"} onClick={onDone}>
            {tr("profileEditor.page.done")}
          </Button>
        </Group>
      </Stack>
    </FormTarget>
  );
}

/** The fields of a block, which are those of the form of the profile. */
function BlockFields({ path, isOfCompany }: { path: Path; isOfCompany: boolean }) {
  const [id, index] = path;
  if (index === "summary") return <ItemFields section="basics" base={["basics"]} fields={SUMMARY_FIELDS} />;
  if (typeof index !== "number") return <SectionFields id={id as SectionId} />;
  if (id === "work") return <WorkEntry index={index} />;
  const section = LIST_SECTIONS.find((candidate) => candidate.id === id);
  if (!section) return null;
  return <ItemFields section={section.id} base={path} fields={isOfCompany ? WORK_PROJECT_FIELDS : section.fields} />;
}
