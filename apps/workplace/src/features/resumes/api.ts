import axios from "axios";
import { PrintsService, RenderService, RenderTemplatesService } from "@repo/api-client";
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

/** What the renderer prints: the body of the preview without its marks for editing. */
export type PrintRequest = Omit<
  Parameters<typeof RenderService.renderControllerPreview>[0],
  "editable"
>;

/**
 * The resume as an A4 PDF, counted against the user's limit. Asked
 * with axios itself: the generated client reads every answer as text, which
 * breaks binary data. The global axios instance still refreshes the session.
 */
export async function printResume(request: PrintRequest): Promise<Blob> {
  try {
    const response = await axios.post<Blob>("/api/prints", request, {
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    // The body of a refusal comes as a blob too
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      error.response.data = parsed(await error.response.data.text());
    }
    throw error;
  }
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** How many PDFs the user may still get. */
export type PrintAllowance = Awaited<
  ReturnType<typeof PrintsService.printsControllerAllowance>
>;

export const printAllowance = () => PrintsService.printsControllerAllowance();
