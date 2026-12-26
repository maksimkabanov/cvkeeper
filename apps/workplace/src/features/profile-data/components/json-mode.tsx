import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Path } from "../model/types";
import { useProfileT } from "../i18n";
import { SectionErrorBoundary } from "../../error-reports/section-error-boundary";
import type { JsonEditor } from "../../profile-json/json-editor";
import { useJsonTools } from "../../profile-json/use-json-tools";
import { useTarget } from "./resume-form";

/** Tells the section or card around that a JSON editor opened; returns how to take it back. */
const JsonScopeContext = createContext<() => () => void>(() => () => undefined);

/**
 * Switches a section or a card between its form and a JSON editor. The
 * editor is loaded when first asked for, and offered only to who has the tools
 * for JSON.
 */
export function useJsonMode(path: Path) {
  const { locale } = useProfileT();
  const tools = useJsonTools();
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
    if (!tools) return;
    setLoading(true);
    const loaded = await tools.loadJsonEditor(locale);
    if (loaded) setEditor(() => loaded);
    setLoading(false);
  };

  return {
    /** Undefined for who is not offered JSON. */
    tools,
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
