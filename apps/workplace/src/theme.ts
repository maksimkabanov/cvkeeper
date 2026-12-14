import { createTheme, Input } from "@mantine/core";

// Close to the shadcn look of the shell: neutral primary and the same radius
export const theme = createTheme({
  primaryColor: "dark",
  defaultRadius: "md",
  cursorType: "pointer",
  components: {
    // Every text field (TextInput, Textarea, Select, PillsInput...) takes its defaults from Input. md has a 16px font:
    // iOS Safari zooms the page in on focus of a smaller one, which also misplaces the caret in modals.
    // Mantine's answer to it: https://help.mantine.dev/q/browser-zooms-on-focus
    Input: Input.extend({ defaultProps: { size: "md" } }),
  },
});
