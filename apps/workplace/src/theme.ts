import { createTheme, type CSSVariablesResolver, Drawer, Input, type MantineColorsTuple, Modal, mergeThemeOverrides, Notification } from "@mantine/core";

/** Shades of the teal of the logo; the sixth is `--primary` of `@repo/ui/styles`. */
const teal: MantineColorsTuple = [
  "#eef7f5", "#d9ece8", "#b3d9d2", "#86c1b8", "#55a599", "#2b8a80", "#0f766e", "#0b5f59", "#094e49", "#073f3b",
];

// The look of the site: its colours, font and radius
export const theme = createTheme({
  colors: { brand: teal },
  primaryColor: "brand",
  primaryShade: 6,
  fontFamily: "var(--font-sans)",
  black: "#10201e",
  defaultRadius: "md",
  cursorType: "pointer",
  components: {
    // Every text field (TextInput, Textarea, Select, PillsInput...) takes its defaults from Input. md has a 16px font:
    // iOS Safari zooms the page in on focus of a smaller one, which also misplaces the caret in modals.
    // Mantine's answer to it: https://help.mantine.dev/q/browser-zooms-on-focus
    Input: Input.extend({ defaultProps: { size: "md" } }),
  },
});

/** The theme with a name for the "x" of every window and message: an icon alone says nothing to a screen reader. */
export const themeWithCloseLabel = (closeLabel: string) => {
  const defaultProps = { closeButtonProps: { "aria-label": closeLabel } };
  return mergeThemeOverrides(theme, {
    components: {
      Modal: Modal.extend({ defaultProps }),
      Drawer: Drawer.extend({ defaultProps }),
      Notification: Notification.extend({ defaultProps }),
    },
  });
};

/**
 * Mantine's own shades of these texts are too pale to read with ease (2.6:1 to
 * 3.6:1): here they have at least 4.5:1, as WCAG AA asks for.
 */
export const readableColors: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    // Also on the light grey of what is selected
    "--mantine-color-dimmed": "#51615e",
    "--mantine-color-default-border": "#cbd8d4",
    "--mantine-color-gray-outline": "var(--mantine-color-dimmed)",
    "--mantine-color-error": "var(--mantine-color-red-9)",
    "--mantine-color-red-text": "var(--mantine-color-red-9)",
    "--mantine-color-orange-text": "#b83a0a",
    "--mantine-color-orange-light-color": "#b83a0a",
    "--mantine-color-yellow-light-color": "#8f5200",
    "--mantine-color-green-light-color": "#237a33",
  },
  dark: {},
});
