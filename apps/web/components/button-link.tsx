import { cn } from "@repo/ui/lib/utils";

const VARIANTS = {
  primary: "bg-primary text-primary-foreground hover:bg-[#0b5f58]",
  outline:
    "border border-border bg-white hover:border-primary/40 hover:bg-mist",
  light: "bg-white text-pine hover:bg-mist",
} as const;

/** Look of the site's large links; the shared `Button` is sized for the workplace. */
export const buttonClass = (
  variant: keyof typeof VARIANTS = "primary",
  className?: string,
) =>
  cn(
    "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-base font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2",
    VARIANTS[variant],
    className,
  );
