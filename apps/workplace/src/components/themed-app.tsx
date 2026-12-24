import { useMemo, type ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { useTranslation } from "@repo/i18n";
import { readableColors, themeWithCloseLabel } from "../theme";

/** Mantine with the theme of the app, whose own texts follow the language of the interface. */
export function ThemedApp({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const closeLabel = t("common.close");
  const theme = useMemo(() => themeWithCloseLabel(closeLabel), [closeLabel]);
  return (
    <MantineProvider theme={theme} cssVariablesResolver={readableColors} defaultColorScheme="light">
      {children}
    </MantineProvider>
  );
}
