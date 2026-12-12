import { useEffect, useRef, useState } from "react";
import { Alert, Center, Loader, Paper, Text } from "@mantine/core";
import { RenderService } from "@repo/api-client";
import type { ResumeSettings } from "../model/settings";

/** How long the preview waits for the next change before rendering. */
const DEBOUNCE_MS = 400;

/** Height of one A4 page at 96 dpi: the frame's size before the first page. */
const PAGE_HEIGHT = 1123;

type PaginatedMessage = { type: "cvkeeper:paginated"; height: number };

const isPaginated = (data: unknown): data is PaginatedMessage =>
  typeof data === "object" &&
  data !== null &&
  (data as { type?: unknown }).type === "cvkeeper:paginated" &&
  typeof (data as { height?: unknown }).height === "number";

/**
 * The resume as the renderer lays it out on A4 pages, in a sandboxed iframe
 * (scripts only, opaque origin). The page fits itself to the frame width and
 * reports its height, which the frame takes.
 */
export function ResumePreview({
  templateId,
  settings,
  data,
  title,
  failedText,
}: {
  templateId: string;
  settings: ResumeSettings;
  data: object;
  title: string;
  failedText: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [html, setHtml] = useState<string>();
  const [height, setHeight] = useState(PAGE_HEIGHT);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const request = JSON.stringify({ templateId, settings, data });

  useEffect(() => {
    let current = true;
    setLoading(true);
    const timer = window.setTimeout(() => {
      RenderService.renderControllerPreview(JSON.parse(request))
        .then((document) => {
          if (!current) return;
          setHtml(document);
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
      if (event.source !== frame.current?.contentWindow) return;
      if (isPaginated(event.data)) setHeight(Math.ceil(event.data.height));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <Paper withBorder radius="lg" className="relative overflow-hidden bg-[#e5e7eb]">
      {failed && (
        <Alert color="red" radius={0}>
          <Text size="sm">{failedText}</Text>
        </Alert>
      )}
      {html === undefined ? (
        !failed && (
          <Center h={480}>
            <Loader />
          </Center>
        )
      ) : (
        <iframe
          ref={frame}
          title={title}
          sandbox="allow-scripts"
          srcDoc={html}
          className="block w-full border-0"
          style={{ height }}
        />
      )}
      {loading && html !== undefined && (
        <div className="absolute right-3 top-3">
          <Loader size="sm" />
        </div>
      )}
    </Paper>
  );
}
