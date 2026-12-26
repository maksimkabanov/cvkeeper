import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ActionIcon, Tooltip } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { CodeXml } from "lucide-react";
import { useAuth } from "../../../components/auth-guard";
import type { Path } from "../model/types";
import { useProfileT } from "../i18n";
import { SectionErrorBoundary } from "../../error-reports/section-error-boundary";
import type { JsonEditor } from "./json-editor";
import { useTarget } from "./resume-form";

/** Tells the section or card around that a JSON editor opened; returns how to take it back. */
const JsonScopeContext = createContext<() => () => void>(() => () => undefined);

/**
 * Switches a section or a card between its form and a JSON editor. The
 * editor is loaded when first asked for. Only an admin is offered it.
 */
export function useJsonMode(path: Path) {
  const { tr } = useProfileT();
  const { isAdmin } = useAuth();
  const reportToParent = useContext(JsonScopeContext);
  const [Editor, setEditor] = useState<typeof JsonEditor | null>(null);
  const [loading, setLoading] = useState(false);
  const [openInside, setOpenInside] = useState(0);
  const busy = Editor !== null || openInside > 0;

  // The cursor goes to a field of the form; the page has asked about unsaved text
  const { target } = useTarget();
  useEffect(() => {
    if (target) setEditor(null);
  }, [target]);

  // Counts for every section and card around, so none of them closes over it
  useEffect(() => (busy ? reportToParent() : undefined), [busy, reportToParent]);

  const report = useCallback(() => {
    setOpenInside((count) => count + 1);
    return () => setOpenInside((count) => count - 1);
  }, []);

  const open = async () => {
    setLoading(true);
    try {
      const module = await import("./json-editor");
      setEditor(() => module.JsonEditor);
    } catch {
      notifications.show({ color: "red", message: tr("profileEditor.json.loadFailed") });
    } finally {
      setLoading(false);
    }
  };

  return {
    offered: isAdmin,
    open: (): void => void open(),
    loading,
    /** Whether an editor is open here or in a card inside. */
    busy,
    /** The form, or the JSON editor in its place. */
    render: (form: ReactNode) =>
      Editor ? (
        // "Try again" closes the broken editor and shows the form again
        <SectionErrorBoundary onReset={() => setEditor(null)}>
          <Editor path={path} onClose={() => setEditor(null)} />
        </SectionErrorBoundary>
      ) : (
        <JsonScopeContext.Provider value={report}>{form}</JsonScopeContext.Provider>
      ),
  };
}

export type JsonMode = ReturnType<typeof useJsonMode>;

/** The quiet `</>` button that opens the JSON editor. */
export function JsonModeButton({ mode, size = "sm" }: { mode: JsonMode; size?: "sm" | "md" }) {
  const { tr } = useProfileT();
  const label = tr("profileEditor.json.edit");
  if (!mode.offered) return null;
  return (
    <Tooltip label={label} openDelay={400} withArrow>
      <ActionIcon
        variant="subtle"
        color="gray"
        size={size}
        onClick={mode.open}
        loading={mode.loading}
        disabled={mode.busy}
        aria-label={label}
        className="opacity-60 hover:opacity-100 focus-visible:opacity-100 data-disabled:bg-transparent data-disabled:opacity-30"
      >
        <CodeXml size={size === "md" ? 17 : 15} />
      </ActionIcon>
    </Tooltip>
  );
}
