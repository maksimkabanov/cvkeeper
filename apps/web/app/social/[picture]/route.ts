import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { locales } from "@repo/i18n";

/**
 * The sharing pictures at addresses that never change (`/social/ru.jpg`), for the pages of the workplace: it is built
 * apart from the site and cannot know the hashed names. All of them are built ahead, so the running server needs no
 * files from `assets/`.
 */
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () =>
  locales.map((locale) => ({ picture: `${locale}.jpg` }));

type Context = { params: Promise<{ picture: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { picture } = await params;
  const file = await readFile(join(process.cwd(), "assets", "social", picture));
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "image/jpeg",
      // The name has no hash: a new picture must get through within a day.
      "Cache-Control": "public, max-age=86400",
    },
  });
}
