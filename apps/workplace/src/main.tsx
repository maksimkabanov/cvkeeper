import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { I18nProvider, useTranslation } from "@repo/i18n";
import { installRefreshOnUnauthorized } from "@repo/api-client/refresh-on-unauthorized";
import App from "./App";
import "./index.css";

import ru from "./locales/ru.json";
import en from "./locales/en.json";
import es from "./locales/es.json";

const resources = { ru, en, es };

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
    <I18nProvider resources={resources}>
      <AppRouter />
    </I18nProvider>
  </React.StrictMode>,
);
