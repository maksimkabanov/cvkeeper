import { useEffect, useRef, useState } from "react";
import { Alert, Button, Code, Group, List, Stack, Text } from "@mantine/core";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { json } from "@codemirror/lang-json";
import {
  bracketMatching,
  defaultHighlightStyle,
  foldGutter,
  foldKeymap,
  indentOnInput,
  syntaxHighlighting,
} from "@codemirror/language";
import { setDiagnostics, type Diagnostic } from "@codemirror/lint";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { applyPartJson, hidesPhoto, partToJson, type JsonEditResult } from "./model/json-edit";
import type { Path } from "../profile-data/model/types";
import { useProfileT } from "../profile-data/i18n";
import { useJsonDraft, useResumeDocument } from "../profile-data/components/resume-form";
import { useJsonTexts } from "./i18n";

const theme = EditorView.theme({
  "&": {
    fontSize: "inherit",
    maxHeight: "65vh",
    border: "1px solid var(--mantine-color-default-border)",
    borderRadius: "var(--mantine-radius-sm)",
  },
  "&.cm-focused": { outline: "none", borderColor: "var(--mantine-primary-color-filled)" },
  ".cm-scroller": { fontFamily: "var(--mantine-font-family-monospace)", lineHeight: "1.5" },
  ".cm-content": { padding: "8px 0" },
  ".cm-gutters": {
    backgroundColor: "transparent",
    border: "none",
    color: "var(--mantine-color-dimmed)",
  },
});

/** Problems shown at once; the rest only adds to the count. */
const SHOWN_PROBLEMS = 10;

type Failure = Exclude<JsonEditResult, { status: "ok" }>;

/**
 * Edits the part of the resume at `path` as JSON, in place of its form.
 * Saving puts it into the document of the form, or shows what is wrong.
 * Loaded on demand (see `loadJsonEditor`), as it brings CodeMirror along.
 */
export function JsonEditor({ path, onClose }: { path: Path; onClose: () => void }) {
  const { tr, issueText } = useProfileT();
  const text = useJsonTexts();
  const { content, update } = useResumeDocument();
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);
  const [initial] = useState(() => partToJson(content, path));
  const [label] = useState(() => text("editor.label"));
  const [dirty, setDirty] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  useJsonDraft(dirty);

  const syntaxText = ({ line, column }: { line: number; column: number }) =>
    text("editor.syntax", { line, column });

  const save = () => {
    const editor = view.current;
    if (!editor) return;
    const typed = editor.state.doc.toString();
    if (typed === initial) return onClose();
    const result = applyPartJson(content, path, typed);
    if (result.status === "ok") {
      update(() => result.content);
      onClose();
      return;
    }
    setFailure(result);
    const diagnostics: Diagnostic[] =
      result.status === "syntax"
        ? [{ ...result.range, severity: "error", message: syntaxText(result) }]
        : result.problems.map((problem) => ({
            ...problem.range,
            severity: "error",
            message: issueText(problem),
          }));
    editor.dispatch(setDiagnostics(editor.state, diagnostics));
    const at = Math.min(...diagnostics.map(({ from }) => from));
    editor.dispatch({ selection: { anchor: at }, scrollIntoView: true });
    editor.focus();
  };

  // The editor is made once; its shortcut calls the latest `save`
  const latestSave = useRef(save);
  useEffect(() => {
    latestSave.current = save;
  });

  useEffect(() => {
    if (!host.current) return;
    const editor = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initial,
        extensions: [
          lineNumbers(),
          foldGutter(),
          history(),
          indentOnInput(),
          bracketMatching(),
          syntaxHighlighting(defaultHighlightStyle),
          json(),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ "aria-label": label }),
          theme,
          keymap.of([
            {
              key: "Mod-s",
              preventDefault: true,
              stopPropagation: true,
              run: () => {
                latestSave.current();
                return true;
              },
            },
            ...defaultKeymap,
            ...historyKeymap,
            ...foldKeymap,
            indentWithTab,
          ]),
          EditorView.updateListener.of((event) => {
            if (event.docChanged) setDirty(event.state.doc.toString() !== initial);
          }),
        ],
      }),
    });
    view.current = editor;
    editor.focus();
    return () => {
      view.current = null;
      editor.destroy();
    };
  }, [initial, label]);

  return (
    <Stack gap="sm">
      {hidesPhoto(content, path) && (
        <Text size="xs" c="dimmed">
          {text("editor.photoHidden")}
        </Text>
      )}
      {/* 16px below `sm`: iOS zooms the page in on focus of a smaller text */}
      <div ref={host} className="text-base sm:text-[13px]" />
      {failure && (
        <Alert color="red" role="alert" title={text("editor.invalid")}>
          {failure.status === "syntax" ? (
            <Text size="sm">{syntaxText(failure)}</Text>
          ) : (
            <>
              <List size="sm" spacing={4}>
                {failure.problems.slice(0, SHOWN_PROBLEMS).map((problem, index) => (
                  <List.Item key={`${problem.path}-${index}`} className="break-words">
                    {problem.path && (
                      <>
                        <Code>{problem.path}</Code>{" — "}
                      </>
                    )}
                    {issueText(problem)}
                  </List.Item>
                ))}
              </List>
              {failure.problems.length > SHOWN_PROBLEMS && (
                <Text size="sm" mt={4}>
                  {text("editor.more", {
                    count: failure.problems.length - SHOWN_PROBLEMS,
                  })}
                </Text>
              )}
            </>
          )}
        </Alert>
      )}
      <Group justify="flex-end" gap="xs">
        <Button variant="default" size="sm" onClick={onClose}>
          {tr("profiles.cancel")}
        </Button>
        <Button size="sm" onClick={save}>
          {tr("profiles.save")}
        </Button>
      </Group>
    </Stack>
  );
}
