import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { createTheme, MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { I18nProvider, useTranslation } from "@repo/i18n";
import { installRefreshOnUnauthorized } from "@repo/api-client/refresh-on-unauthorized";
import App from "./App";
import "./index.css";

import ru from "./locales/ru.json";
import en from "./locales/en.json";
import es from "./locales/es.json";

const resources = { ru, en, es };

// Close to the shadcn look of the shell: neutral primary and the same radius
const theme = createTheme({
  primaryColor: "dark",
  defaultRadius: "md",
  cursorType: "pointer",
});

// Access tokens live 15 minutes: renew them via the refresh cookie on 401.
installRefreshOnUnauthorized();

const getBasename = () => {
  const pathname = window.location.pathname;
  const match = pathname.match(
    /^(\/[a-zA-Z]{2,3}(?:-[a-zA-Z]{2,3})?)?\/workplace/i,
  );
  return match ? match[0] : "/workplace";
};

function AppRouter() {
  const { locale } = useTranslation();
  return (
    <BrowserRouter
      key={locale}
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
      basename={getBasename()}
    >
      <App />
    </BrowserRouter>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="light">
      <ModalsProvider>
        <Notifications position="bottom-right" />
        <I18nProvider resources={resources}>
          <AppRouter />
        </I18nProvider>
      </ModalsProvider>
    </MantineProvider>
  </React.StrictMode>,
);
