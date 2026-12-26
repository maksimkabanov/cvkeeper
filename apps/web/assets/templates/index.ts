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
import enTimelineTeal from "./en-timeline-teal.webp";
import enTimelineIndigo from "./en-timeline-indigo.webp";
import enTimelineRose from "./en-timeline-rose.webp";
import enTimelineSlate from "./en-timeline-slate.webp";
import enBannerTeal from "./en-banner-teal.webp";
import enBannerIndigo from "./en-banner-indigo.webp";
import enBannerRose from "./en-banner-rose.webp";
import enBannerSlate from "./en-banner-slate.webp";
import esClassicTeal from "./es-classic-teal.webp";
import esClassicIndigo from "./es-classic-indigo.webp";
import esClassicRose from "./es-classic-rose.webp";
import esClassicSlate from "./es-classic-slate.webp";
import esHighlightTeal from "./es-highlight-teal.webp";
import esHighlightIndigo from "./es-highlight-indigo.webp";
import esHighlightRose from "./es-highlight-rose.webp";
import esHighlightSlate from "./es-highlight-slate.webp";
import esSimplePlain from "./es-simple-plain.webp";
import esTimelineTeal from "./es-timeline-teal.webp";
import esTimelineIndigo from "./es-timeline-indigo.webp";
import esTimelineRose from "./es-timeline-rose.webp";
import esTimelineSlate from "./es-timeline-slate.webp";
import esBannerTeal from "./es-banner-teal.webp";
import esBannerIndigo from "./es-banner-indigo.webp";
import esBannerRose from "./es-banner-rose.webp";
import esBannerSlate from "./es-banner-slate.webp";
import ruClassicTeal from "./ru-classic-teal.webp";
import ruClassicIndigo from "./ru-classic-indigo.webp";
import ruClassicRose from "./ru-classic-rose.webp";
import ruClassicSlate from "./ru-classic-slate.webp";
import ruHighlightTeal from "./ru-highlight-teal.webp";
import ruHighlightIndigo from "./ru-highlight-indigo.webp";
import ruHighlightRose from "./ru-highlight-rose.webp";
import ruHighlightSlate from "./ru-highlight-slate.webp";
import ruSimplePlain from "./ru-simple-plain.webp";
import ruTimelineTeal from "./ru-timeline-teal.webp";
import ruTimelineIndigo from "./ru-timeline-indigo.webp";
import ruTimelineRose from "./ru-timeline-rose.webp";
import ruTimelineSlate from "./ru-timeline-slate.webp";
import ruBannerTeal from "./ru-banner-teal.webp";
import ruBannerIndigo from "./ru-banner-indigo.webp";
import ruBannerRose from "./ru-banner-rose.webp";
import ruBannerSlate from "./ru-banner-slate.webp";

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
    timeline: {
      teal: enTimelineTeal,
      indigo: enTimelineIndigo,
      rose: enTimelineRose,
      slate: enTimelineSlate,
    },
    banner: {
      teal: enBannerTeal,
      indigo: enBannerIndigo,
      rose: enBannerRose,
      slate: enBannerSlate,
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
    timeline: {
      teal: esTimelineTeal,
      indigo: esTimelineIndigo,
      rose: esTimelineRose,
      slate: esTimelineSlate,
    },
    banner: {
      teal: esBannerTeal,
      indigo: esBannerIndigo,
      rose: esBannerRose,
      slate: esBannerSlate,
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
    timeline: {
      teal: ruTimelineTeal,
      indigo: ruTimelineIndigo,
      rose: ruTimelineRose,
      slate: ruTimelineSlate,
    },
    banner: {
      teal: ruBannerTeal,
      indigo: ruBannerIndigo,
      rose: ruBannerRose,
      slate: ruBannerSlate,
    },
  },
} as const;
