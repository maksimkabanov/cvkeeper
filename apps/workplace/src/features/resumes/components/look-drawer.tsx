import type { ReactNode } from "react";
import { UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { ChevronUp, SlidersHorizontal } from "lucide-react";
import { Drawer } from "../../windows/windows";
import { useProfileT } from "../../profile-data/i18n";
import {
  FONT_NAMES,
  LANGUAGE_NAMES,
  offers,
  templateText,
  type CatalogTemplate,
  type ResumeSettings,
} from "../model/settings";

/**
 * The template and its settings beside the resume, which stays in sight and shows what each choice does: from the
 * side, or on narrow screens over its lower half. The resume scrolls meanwhile, unless it is `covered`.
 */
export function LookDrawer({
  opened,
  onClose,
  covered = false,
  zIndex,
  children,
}: {
  opened: boolean;
  onClose: () => void;
  /** For a resume that reacts to clicks: a click beside the drawer only closes it. */
  covered?: boolean;
  /** Above the window it opens in, when that one is not at the usual height. */
  zIndex?: number;
  children: ReactNode;
}) {
  const { tr } = useProfileT();
  // Tailwind's `lg`, where the print dialog puts the settings beside the resume
  const wide = useMediaQuery("(min-width: 64rem)", true, { getInitialValueInEffect: false });
  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position={wide ? "right" : "bottom"}
      size={wide ? "sm" : "55dvh"}
      title={tr("profileEditor.page.template")}
      closeButtonProps={{ "aria-label": tr("print.close"), size: "lg" }}
      zIndex={zIndex}
      withOverlay={covered}
      overlayProps={{ backgroundOpacity: 0.1 }}
      lockScroll={covered}
      shadow="xl"
      styles={wide ? undefined : { content: { borderRadius: "16px 16px 0 0", borderTop: "1px solid var(--border)" } }}
    >
      {children}
    </Drawer>
  );
}

/** Opens the settings on narrow screens. It names what is chosen, so that it is clear what can be changed. */
export function LookButton({
  template,
  shown,
  locale,
  onClick,
}: {
  template: CatalogTemplate;
  shown: Required<ResumeSettings>;
  locale: string;
  onClick: () => void;
}) {
  const { tr } = useProfileT();
  return (
    <UnstyledButton
      onClick={onClick}
      aria-haspopup="dialog"
      className="flex w-full items-center gap-3 rounded-xl border border-border bg-background px-4 py-2.5 shadow-lg"
    >
      <SlidersHorizontal className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{tr("print.changeLook")}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {offers(template, "accentColor") && (
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: shown.accentColor }} />
          )}
          <span className="truncate">
            {[templateText(template, locale).name, FONT_NAMES[shown.font], LANGUAGE_NAMES[shown.language]].join(" · ")}
          </span>
        </span>
      </span>
      <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
    </UnstyledButton>
  );
}
