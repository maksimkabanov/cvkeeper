import { RenderTemplatesService } from "@repo/api-client";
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
