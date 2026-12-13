import axios from "axios";
import { RenderService, RenderTemplatesService } from "@repo/api-client";
import type { CatalogTemplate } from "./model/settings";

let catalog: Promise<CatalogTemplate[]> | undefined;

/**
 * The renderer's template catalog. It changes only with a deployment, so it
 * is asked once per session (again after a failure).
 */
export function templateCatalog(): Promise<CatalogTemplate[]> {
  catalog ??= RenderTemplatesService.templatesControllerList().catch(
    (error: unknown) => {
      catalog = undefined;
      throw error;
    },
  );
  return catalog;
}

let sample: Promise<object> | undefined;

/**
 * The renderer's made-up resume that fills every field, to show templates
 * with. Asked once per session (again after a failure).
 */
export function sampleResume(): Promise<object> {
  sample ??= RenderService.renderControllerSample().catch((error: unknown) => {
    sample = undefined;
    throw error;
  });
  return sample;
}

/** What the renderer prints: the same body as the preview. */
export type PrintRequest = Parameters<typeof RenderService.renderControllerPreview>[0];

/**
 * The resume as an A4 PDF from the renderer (`POST /api/render/pdf`). Asked
 * with axios itself: the generated client reads every answer as text, which
 * breaks binary data. The global axios instance still refreshes the session.
 */
export async function printResume(request: PrintRequest): Promise<Blob> {
  const response = await axios.post<Blob>("/api/render/pdf", request, {
    responseType: "blob",
  });
  return response.data;
}
