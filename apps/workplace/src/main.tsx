import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { I18nProvider } from "@repo/i18n";
import { installRefreshOnUnauthorized } from "@repo/api-client/refresh-on-unauthorized";
import App from "./App";
import { installErrorReports, rootErrorOptions } from "./features/error-reports/install-error-reports";
import { ErrorPage } from "./pages/error";
import { sendInterfaceLanguage } from "./request-language";
import { theme } from "./theme";
import "./index.css";

import ru from "./locales/ru.json";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import pt from "./locales/pt.json";

const resources = { ru, en, es, fr, pt };

// Errors nobody caught go to the API, which passes them on to Sentry.
installErrorReports();

// Access tokens live 15 minutes: renew them via the refresh cookie on 401.
installRefreshOnUnauthorized();

// Emails come in the language of the interface.
sendInterfaceLanguage();

const getBasename = () => {
  const pathname = window.location.pathname;
  const match = pathname.match(
    /^(\/[a-zA-Z]{2,3}(?:-[a-zA-Z]{2,3})?)?\/workplace/i,
  );
  return match ? match[0] : "/workplace";
};

// A data router: only this kind can hold back a navigation (`useUnsavedChanges`).
const router = createBrowserRouter([{ path: "*", element: <App />, errorElement: <ErrorPage /> }], {
  basename: getBasename(),
  future: { v7_relativeSplatPath: true },
});

// The locale is part of the router's basename, so another language is another
// document. The browser then asks about unsaved changes itself (`beforeunload`).
const openInLanguage = (path: string) => window.location.assign(path);

ReactDOM.createRoot(document.getElementById("root")!, rootErrorOptions).render(
  <React.StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="light">
      <ModalsProvider>
        {/* Above the feedback button, which is in the same corner */}
        <Notifications position="bottom-right" styles={{ root: { marginBottom: 56 } }} />
        <I18nProvider resources={resources} onNavigate={openInLanguage}>
          <RouterProvider router={router} future={{ v7_startTransition: true }} />
        </I18nProvider>
      </ModalsProvider>
    </MantineProvider>
  </React.StrictMode>,
);
