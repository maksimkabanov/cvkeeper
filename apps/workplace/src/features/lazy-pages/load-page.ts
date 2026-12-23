import { hasUnsaved } from "../unsaved/ask-to-leave";

const KEY = "cvkeeper.reloadedForPage";

/**
 * Loads the code of a page for `lazy`. A tab left open over a deploy asks for a
 * file the new version no longer has, so a failure reloads the app, once: when
 * the file is missing after that too, the error goes on to the error page.
 */
export async function loadPage<Page>(load: () => Promise<Page>): Promise<Page> {
  try {
    const page = await load();
    forgetReload();
    return page;
  } catch (error) {
    // Without a connection a reload would lose the app that is still open
    if (navigator.onLine === false || hasUnsaved() || !rememberReload())
      throw error;
    window.location.reload();
    // Keeps the loader in place until the browser leaves
    return new Promise<never>(() => undefined);
  }
}

/** False when the tab has already reloaded, or cannot remember it and might do so forever. */
function rememberReload(): boolean {
  try {
    if (sessionStorage.getItem(KEY)) return false;
    sessionStorage.setItem(KEY, "1");
    return true;
  } catch {
    return false;
  }
}

function forgetReload(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing could be remembered either
  }
}
