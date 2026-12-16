// Written by scripts/capture-templates.mjs. Do not edit.
import enClassicTeal from "./en-classic-teal.webp";
import enClassicIndigo from "./en-classic-indigo.webp";
import enClassicRose from "./en-classic-rose.webp";
import enClassicSlate from "./en-classic-slate.webp";
import enHighlightTeal from "./en-highlight-teal.webp";
import enHighlightIndigo from "./en-highlight-indigo.webp";
import enHighlightRose from "./en-highlight-rose.webp";
import enHighlightSlate from "./en-highlight-slate.webp";
import enSimplePlain from "./en-simple-plain.webp";
import esClassicTeal from "./es-classic-teal.webp";
import esClassicIndigo from "./es-classic-indigo.webp";
import esClassicRose from "./es-classic-rose.webp";
import esClassicSlate from "./es-classic-slate.webp";
import esHighlightTeal from "./es-highlight-teal.webp";
import esHighlightIndigo from "./es-highlight-indigo.webp";
import esHighlightRose from "./es-highlight-rose.webp";
import esHighlightSlate from "./es-highlight-slate.webp";
import esSimplePlain from "./es-simple-plain.webp";
import ruClassicTeal from "./ru-classic-teal.webp";
import ruClassicIndigo from "./ru-classic-indigo.webp";
import ruClassicRose from "./ru-classic-rose.webp";
import ruClassicSlate from "./ru-classic-slate.webp";
import ruHighlightTeal from "./ru-highlight-teal.webp";
import ruHighlightIndigo from "./ru-highlight-indigo.webp";
import ruHighlightRose from "./ru-highlight-rose.webp";
import ruHighlightSlate from "./ru-highlight-slate.webp";
import ruSimplePlain from "./ru-simple-plain.webp";

/** Accent colours of the demo. */
export const SHOT_COLORS = {
  teal: "#0f766e",
  indigo: "#4338ca",
  rose: "#be123c",
  slate: "#1f2937",
} as const;

/** First pages by language, template and colour (`plain` for a template without a colour setting). */
export const TEMPLATE_SHOTS = {
  en: {
    classic: {
      teal: enClassicTeal,
      indigo: enClassicIndigo,
      rose: enClassicRose,
      slate: enClassicSlate,
    },
    highlight: {
      teal: enHighlightTeal,
      indigo: enHighlightIndigo,
      rose: enHighlightRose,
      slate: enHighlightSlate,
    },
    simple: {
      plain: enSimplePlain,
    },
  },
  es: {
    classic: {
      teal: esClassicTeal,
      indigo: esClassicIndigo,
      rose: esClassicRose,
      slate: esClassicSlate,
    },
    highlight: {
      teal: esHighlightTeal,
      indigo: esHighlightIndigo,
      rose: esHighlightRose,
      slate: esHighlightSlate,
    },
    simple: {
      plain: esSimplePlain,
    },
  },
  ru: {
    classic: {
      teal: ruClassicTeal,
      indigo: ruClassicIndigo,
      rose: ruClassicRose,
      slate: ruClassicSlate,
    },
    highlight: {
      teal: ruHighlightTeal,
      indigo: ruHighlightIndigo,
      rose: ruHighlightRose,
      slate: ruHighlightSlate,
    },
    simple: {
      plain: ruSimplePlain,
    },
  },
} as const;
