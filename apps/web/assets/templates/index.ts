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
import frClassicTeal from "./fr-classic-teal.webp";
import frClassicIndigo from "./fr-classic-indigo.webp";
import frClassicRose from "./fr-classic-rose.webp";
import frClassicSlate from "./fr-classic-slate.webp";
import frHighlightTeal from "./fr-highlight-teal.webp";
import frHighlightIndigo from "./fr-highlight-indigo.webp";
import frHighlightRose from "./fr-highlight-rose.webp";
import frHighlightSlate from "./fr-highlight-slate.webp";
import frSimplePlain from "./fr-simple-plain.webp";
import ptClassicTeal from "./pt-classic-teal.webp";
import ptClassicIndigo from "./pt-classic-indigo.webp";
import ptClassicRose from "./pt-classic-rose.webp";
import ptClassicSlate from "./pt-classic-slate.webp";
import ptHighlightTeal from "./pt-highlight-teal.webp";
import ptHighlightIndigo from "./pt-highlight-indigo.webp";
import ptHighlightRose from "./pt-highlight-rose.webp";
import ptHighlightSlate from "./pt-highlight-slate.webp";
import ptSimplePlain from "./pt-simple-plain.webp";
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
  fr: {
    classic: {
      teal: frClassicTeal,
      indigo: frClassicIndigo,
      rose: frClassicRose,
      slate: frClassicSlate,
    },
    highlight: {
      teal: frHighlightTeal,
      indigo: frHighlightIndigo,
      rose: frHighlightRose,
      slate: frHighlightSlate,
    },
    simple: {
      plain: frSimplePlain,
    },
  },
  pt: {
    classic: {
      teal: ptClassicTeal,
      indigo: ptClassicIndigo,
      rose: ptClassicRose,
      slate: ptClassicSlate,
    },
    highlight: {
      teal: ptHighlightTeal,
      indigo: ptHighlightIndigo,
      rose: ptHighlightRose,
      slate: ptHighlightSlate,
    },
    simple: {
      plain: ptSimplePlain,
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
