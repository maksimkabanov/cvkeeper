import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { I18nProvider } from "@repo/i18n";
import { installRefreshOnUnauthorized } from "@repo/api-client/refresh-on-unauthorized";
import App from "./App";
import { ThemedApp } from "./components/themed-app";
import { installErrorReports, rootErrorOptions } from "./features/error-reports/install-error-reports";
import { CLOSES_ITSELF } from "./features/windows/window-stack";
import { ErrorPage } from "./pages/error";
import { applyLanguage, chooseLanguage, openInterface } from "./language";
import "./index.css";

import ru from "./locales/ru.json";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import pt from "./locales/pt.json";

/** Windows of `modals` have an Escape of their own: the ones under them must stay. */
const QUESTIONS = { closeOnEscape: true, [CLOSES_ITSELF]: true };

const resources = { ru, en, es, fr, pt };

// Errors nobody caught go to the API, which passes them on to Sentry.
installErrorReports();

// Access tokens live 15 minutes: renew them via the refresh cookie on 401.
installRefreshOnUnauthorized();

// Before the router: it takes the language out of the address.
const locale = openInterface(window);
applyLanguage(locale);

// A data router: only this kind can hold back a navigation (`useUnsavedChanges`).
const router = createBrowserRouter([{ path: "*", element: <App />, errorElement: <ErrorPage /> }], {
  basename: "/workplace",
  future: { v7_relativeSplatPath: true },
});

ReactDOM.createRoot(document.getElementById("root")!, rootErrorOptions).render(
  <React.StrictMode>
    <I18nProvider resources={resources} initialLocale={locale} onLocaleChange={chooseLanguage}>
      <ThemedApp>
        <ModalsProvider modalProps={QUESTIONS}>
          {/* Above the feedback button, which is in the same corner */}
          <Notifications position="bottom-right" styles={{ root: { marginBottom: 56 } }} />
          <RouterProvider router={router} future={{ v7_startTransition: true }} />
        </ModalsProvider>
      </ThemedApp>
    </I18nProvider>
  </React.StrictMode>,
);
