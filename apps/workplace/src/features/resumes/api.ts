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
