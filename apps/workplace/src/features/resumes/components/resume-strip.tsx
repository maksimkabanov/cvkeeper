import { useEffect, useRef, useState, type ReactNode } from "react";
import { ModalCloseButton, ModalContent, ModalHeader, ModalTitle, UnstyledButton } from "@mantine/core";
import { cn } from "@repo/ui/lib/utils";
import { PageLoader } from "../../../components/page-loader";
import { useProfileT } from "../../profile-data/i18n";
import { ModalRoot } from "../../windows/windows";

type StripItem = {
  id: string;
  /** What the button that leads to it says. */
  name: string;
  /** Above the pages, always in sight. */
  heading: ReactNode;
  /** The pages; they are not made before they are about to be seen. */
  pages: ReactNode;
};

/** How much of a column is seen when its name is marked. */
const IN_SIGHT = 0.6;

/** A window over the whole screen, of the height a `ResumeStrip` needs. */
export function StripWindow({
  opened,
  title,
  onClose,
  children,
}: {
  opened: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { tr } = useProfileT();
  return (
    <ModalRoot opened={opened} onClose={onClose} fullScreen>
      <ModalContent>
        <div className="flex h-dvh flex-col">
          <ModalHeader className="shrink-0 border-b border-border/60">
            <ModalTitle className="min-w-0 flex-1 truncate" fw={600}>
              {title}
            </ModalTitle>
            <ModalCloseButton aria-label={tr("print.close")} />
          </ModalHeader>
          {children}
        </div>
      </ModalContent>
    </ModalRoot>
  );
}

const scrolling = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";

/**
 * Resumes in a row that scrolls sideways, each scrolling on its own: as many as fit on a wide screen, one on a phone.
 * Their names above lead to them. It fills a parent that is a column of a fixed height.
 */
export function ResumeStrip({ items, label }: { items: StripItem[]; label: string }) {
  const strip = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLElement>(null);
  /** Those that were near once: they stay, so that scrolling back shows them at once. */
  const [reached, setReached] = useState<ReadonlySet<string>>(new Set());
  const [inSight, setInSight] = useState<ReadonlySet<string>>(new Set());
  const ids = JSON.stringify(items.map(({ id }) => id));

  useEffect(() => {
    const root = strip.current;
    if (!root) return;
    const idOf = ({ target }: IntersectionObserverEntry) => (target as HTMLElement).dataset.resume ?? "";
    const near = new IntersectionObserver(
      (entries) => {
        const come = entries.filter(({ isIntersecting }) => isIntersecting).map(idOf);
        if (come.length > 0) setReached((before) => new Set([...before, ...come]));
      },
      { root, rootMargin: "0px 50%" },
    );
    const seen = new IntersectionObserver(
      (entries) =>
        setInSight((before) => {
          const after = new Set(before);
          for (const entry of entries) {
            if (entry.intersectionRatio >= IN_SIGHT) after.add(idOf(entry));
            else after.delete(idOf(entry));
          }
          return after;
        }),
      { root, threshold: IN_SIGHT },
    );
    for (const column of root.children) {
      near.observe(column);
      seen.observe(column);
    }
    return () => {
      near.disconnect();
      seen.disconnect();
    };
  }, [ids]);

  // The names scroll on their own: those of the resumes in sight are kept in the middle
  useEffect(() => {
    const row = names.current;
    const marked = row?.querySelectorAll<HTMLElement>("[data-in-sight]");
    if (!row || !marked?.length) return;
    const start = marked[0].getBoundingClientRect().left;
    const end = marked[marked.length - 1].getBoundingClientRect().right;
    const { left, width } = row.getBoundingClientRect();
    row.scrollBy({ left: (start + end) / 2 - left - width / 2, behavior: scrolling() });
  }, [inSight]);

  const goTo = (index: number) => {
    strip.current?.children[index]?.scrollIntoView({
      behavior: scrolling(),
      inline: "center",
      block: "nearest",
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <nav ref={names} aria-label={label} className="flex shrink-0 gap-2 overflow-x-auto px-4 py-3">
        {items.map(({ id, name }, index) => (
          <UnstyledButton
            key={id}
            onClick={() => goTo(index)}
            data-in-sight={inSight.has(id) || undefined}
            className={cn(
              "h-9 max-w-56 shrink-0 truncate rounded-full border px-3.5 text-sm transition-colors pointer-coarse:h-10",
              inSight.has(id) ? "border-primary bg-primary/5 font-semibold" : "border-border hover:bg-muted/50",
            )}
          >
            {name}
          </UnstyledButton>
        ))}
      </nav>
      <div
        ref={strip}
        className="flex min-h-0 flex-1 snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-4 pb-4 md:snap-proximity"
      >
        {items.map(({ id, name, heading, pages }) => (
          <section
            key={id}
            data-resume={id}
            aria-label={name}
            // The outer ones stand in the middle when all fit
            className="flex w-full shrink-0 snap-center flex-col gap-3 first:ml-auto last:mr-auto md:w-[440px] 2xl:w-[560px]"
          >
            <div className="shrink-0">{heading}</div>
            <div
              // Scrolled with the arrow keys once in focus
              role="region"
              aria-label={name}
              tabIndex={0}
              className="min-h-0 flex-1 overflow-y-auto"
            >
              {reached.has(id) ? pages : <PageLoader />}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
