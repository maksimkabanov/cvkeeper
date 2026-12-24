import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { I18nProvider, type Dictionary } from "@repo/i18n";
import { installRefreshOnUnauthorized } from "@repo/api-client/refresh-on-unauthorized";
import App from "./App";
import { ThemedApp } from "./components/themed-app";
import { installErrorReports, rootErrorOptions } from "./features/error-reports/install-error-reports";
import { CLOSES_ITSELF } from "./features/windows/window-stack";
import { reportError } from "./features/error-reports/report-error";
import { loadDictionary } from "./locales/load-dictionary";
import { ErrorPage } from "./pages/error";
import { StartFailedPage } from "./pages/start-failed";
import { applyLanguage, languageShown, openInterface } from "./language";
import "./index.css";

/** Windows of `modals` have an Escape of their own: the ones under them must stay. */
const QUESTIONS = { closeOnEscape: true, [CLOSES_ITSELF]: true };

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

const app = (dictionary: Dictionary) => (
  <React.StrictMode>
    <I18nProvider
      initialLocale={locale}
      initialDictionary={dictionary}
      loadDictionary={loadDictionary}
      onLocaleChange={languageShown}
    >
      <ThemedApp>
        <ModalsProvider modalProps={QUESTIONS}>
          {/* Above the feedback button, which is in the same corner */}
          <Notifications position="bottom-right" styles={{ root: { marginBottom: 56 } }} />
          <RouterProvider router={router} future={{ v7_startTransition: true }} />
        </ModalsProvider>
      </ThemedApp>
    </I18nProvider>
  </React.StrictMode>
);

const root = ReactDOM.createRoot(document.getElementById("root")!, rootErrorOptions);
loadDictionary(locale).then(
  (dictionary) => root.render(app(dictionary)),
  (error: unknown) => {
    reportError(error, "render");
    root.render(<StartFailedPage locale={locale} />);
  },
);
