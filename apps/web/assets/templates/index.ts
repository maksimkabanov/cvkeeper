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
import frClassicTeal from "./fr-classic-teal.webp";
import frClassicIndigo from "./fr-classic-indigo.webp";
import frClassicRose from "./fr-classic-rose.webp";
import frClassicSlate from "./fr-classic-slate.webp";
import frHighlightTeal from "./fr-highlight-teal.webp";
import frHighlightIndigo from "./fr-highlight-indigo.webp";
import frHighlightRose from "./fr-highlight-rose.webp";
import frHighlightSlate from "./fr-highlight-slate.webp";
import frSimplePlain from "./fr-simple-plain.webp";
import frTimelineTeal from "./fr-timeline-teal.webp";
import frTimelineIndigo from "./fr-timeline-indigo.webp";
import frTimelineRose from "./fr-timeline-rose.webp";
import frTimelineSlate from "./fr-timeline-slate.webp";
import frBannerTeal from "./fr-banner-teal.webp";
import frBannerIndigo from "./fr-banner-indigo.webp";
import frBannerRose from "./fr-banner-rose.webp";
import frBannerSlate from "./fr-banner-slate.webp";
import ptClassicTeal from "./pt-classic-teal.webp";
import ptClassicIndigo from "./pt-classic-indigo.webp";
import ptClassicRose from "./pt-classic-rose.webp";
import ptClassicSlate from "./pt-classic-slate.webp";
import ptHighlightTeal from "./pt-highlight-teal.webp";
import ptHighlightIndigo from "./pt-highlight-indigo.webp";
import ptHighlightRose from "./pt-highlight-rose.webp";
import ptHighlightSlate from "./pt-highlight-slate.webp";
import ptSimplePlain from "./pt-simple-plain.webp";
import ptTimelineTeal from "./pt-timeline-teal.webp";
import ptTimelineIndigo from "./pt-timeline-indigo.webp";
import ptTimelineRose from "./pt-timeline-rose.webp";
import ptTimelineSlate from "./pt-timeline-slate.webp";
import ptBannerTeal from "./pt-banner-teal.webp";
import ptBannerIndigo from "./pt-banner-indigo.webp";
import ptBannerRose from "./pt-banner-rose.webp";
import ptBannerSlate from "./pt-banner-slate.webp";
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
    timeline: {
      teal: frTimelineTeal,
      indigo: frTimelineIndigo,
      rose: frTimelineRose,
      slate: frTimelineSlate,
    },
    banner: {
      teal: frBannerTeal,
      indigo: frBannerIndigo,
      rose: frBannerRose,
      slate: frBannerSlate,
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
    timeline: {
      teal: ptTimelineTeal,
      indigo: ptTimelineIndigo,
      rose: ptTimelineRose,
      slate: ptTimelineSlate,
    },
    banner: {
      teal: ptBannerTeal,
      indigo: ptBannerIndigo,
      rose: ptBannerRose,
      slate: ptBannerSlate,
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
