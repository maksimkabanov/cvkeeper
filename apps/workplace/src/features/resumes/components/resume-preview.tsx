import { useEffect, useRef, useState, type ReactNode } from "react";
import { Alert, Center, Loader, Paper, Text } from "@mantine/core";
import { RenderService } from "@repo/api-client";
import { withPhotoItself } from "../../profile-data/photo-itself";
import { useSkillLevels } from "../../skills/skill-levels";
import { useCompany } from "../../company/use-company";
import { parseMarks, type Mark } from "../../page-editor/model/marks";
import type { PrintRequest } from "../api";
import type { ResumeSettings } from "../model/settings";

/** How long the preview waits for the next change before rendering. */
const DEBOUNCE_MS = 400;

/** Height of one A4 page at 96 dpi: the frame's size before the first page. */
const PAGE_HEIGHT = 1123;

/** Becomes the document it is sent, see the file in `public`. */
const FRAME_URL = "/workplace/preview-frame.html";

type PaginatedMessage = { type: "cvkeeper:paginated"; height: number; marks?: unknown };

const isPaginated = (data: unknown): data is PaginatedMessage =>
  typeof data === "object" &&
  data !== null &&
  (data as { type?: unknown }).type === "cvkeeper:paginated" &&
  typeof (data as { height?: unknown }).height === "number";

type Document = { version: number; html: string; data: object };

/** A document whose pages are laid out. */
export type LaidOutPage = Document & {
  height: number;
  /** What its elements show, for a page rendered with `overlay`. */
  marks: Mark[];
};

/**
 * The resume as the renderer lays it out on A4 pages, in a sandboxed iframe
 * (scripts and links in new tabs only, opaque origin). The page fits itself to the frame width and
 * reports its height, which the frame takes. A new document is laid out unseen
 * behind the last one and takes its place when ready, so changes do not flicker.
 *
 * With `overlay` the page is rendered for editing, and what it returns lies over the frame.
 */
export function ResumePreview({
  templateId,
  settings,
  data,
  brand,
  title,
  failedText,
  overlay,
}: {
  templateId: string;
  settings: ResumeSettings;
  data: object;
  /** The company above an anonymous resume; above any other stands what the company has chosen for them. */
  brand?: PrintRequest["brand"];
  title: string;
  failedText: string;
  overlay?: (page: LaidOutPage) => ReactNode;
}) {
  // Each document gets a frame of its own: loading the same frame again adds an
  // entry to the browser's history, and "back" would step through them.
  const frames = useRef(new Map<number, HTMLIFrameElement>());
  const filled = useRef(new WeakSet<HTMLIFrameElement>());
  const lastVersion = useRef(0);
  const [shown, setShown] = useState<LaidOutPage>();
  const [next, setNext] = useState<Document>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const { namedBrand } = useCompany();
  const editable = overlay !== undefined;
  const skillLevels = useSkillLevels({ settings, data });
  const request = JSON.stringify({
    templateId,
    settings,
    data,
    brand: brand ?? namedBrand,
    skillLevels,
    ...(editable && { editable }),
  });

  useEffect(() => {
    let current = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      const body = JSON.parse(request);
      withPhotoItself(body.data as object)
        .then((data) => RenderService.renderControllerPreview({ ...body, data }))
        .then((html) => {
          if (!current) return;
          lastVersion.current += 1;
          setNext({ version: lastVersion.current, html, data: body.data });
          setFailed(false);
        })
        .catch(() => current && setFailed(true))
        .finally(() => current && setLoading(false));
    }, DEBOUNCE_MS);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [request]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isPaginated(event.data)) return;
      const document = [next, shown].find(
        (candidate) =>
          candidate && frames.current.get(candidate.version)?.contentWindow === event.source,
      );
      if (!document) return;
      setShown({
        version: document.version,
        html: document.html,
        data: document.data,
        height: Math.ceil(event.data.height),
        marks: parseMarks(event.data.marks),
      });
      if (document === next) setNext(undefined);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [next, shown]);

  /**
   * Once for a frame: should it ever load again, with another site, that site
   * must not get the resume.
   */
  const fill = (frame: HTMLIFrameElement, html: string) => {
    if (filled.current.has(frame)) return;
    filled.current.add(frame);
    // A sandboxed frame has no origin to name
    frame.contentWindow?.postMessage({ html }, "*");
  };

  const height = shown?.height ?? PAGE_HEIGHT;
  const documents: Document[] = [shown, next].filter((document) => document !== undefined);

  return (
    <Paper withBorder radius="lg" className="overflow-hidden bg-[#e5e7eb]">
      {failed && (
        <Alert color="red" radius={0}>
          <Text size="sm">{failedText}</Text>
        </Alert>
      )}
      {documents.length === 0 ? (
        !failed && (
          <Center h={480}>
            <Loader />
          </Center>
        )
      ) : (
        <div className="relative" style={{ height }}>
          {documents.map((document) => {
            // As tall as the shown one: browsers put off the work of a frame out of view
            const waiting = shown !== undefined && document !== shown;
            return (
              <iframe
                key={document.version}
                ref={(frame) => {
                  if (frame) frames.current.set(document.version, frame);
                  else frames.current.delete(document.version);
                }}
                title={title}
                sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
                src={FRAME_URL}
                onLoad={(event) => fill(event.currentTarget, document.html)}
                aria-hidden={waiting || undefined}
                // With an overlay the links of the resume are under it, out of reach for the mouse too
                tabIndex={waiting || editable ? -1 : undefined}
                className={`absolute inset-x-0 top-0 block w-full border-0 ${waiting ? "pointer-events-none opacity-0" : ""}`}
                style={{ height }}
              />
            );
          })}
          {shown && overlay?.(shown)}
          {(loading || next) && shown && (
            <div className="pointer-events-none absolute right-3 top-3">
              <Loader size="sm" />
            </div>
          )}
        </div>
      )}
    </Paper>
  );
}
