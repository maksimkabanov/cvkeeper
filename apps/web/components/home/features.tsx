import {
  Braces,
  Camera,
  Eye,
  FolderTree,
  ScanText,
  SeparatorHorizontal,
  type LucideIcon,
} from "lucide-react";
import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";

/** The smaller features, a phrase each. */
export function Features({ locale }: { locale: Locale }) {
  const { title, items } = resources[locale].home.features;
  const icons: Record<keyof typeof items, LucideIcon> = {
    ats: ScanText,
    pages: SeparatorHorizontal,
    preview: Eye,
    projects: FolderTree,
    photo: Camera,
    json: Braces,
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
        {title}
      </h2>
      <ul className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(icons) as (keyof typeof items)[]).map((id) => {
          const Icon = icons[id];
          return (
            <li key={id} className="flex gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-mist text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="font-semibold">{items[id].title}</h3>
                <p className="mt-0.5 leading-snug text-muted-foreground">
                  {items[id].text}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
