import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { I18nProvider, type Locale, isLocale, defaultLocale } from "@repo/i18n";
import App from "./App";
import "./index.css";

const getLocaleFromPath = (): Locale => {
  const match = window.location.pathname.match(/^\/([a-zA-Z]{2,3})/);
  const pathLocale = match ? match[1] : "";
  return isLocale(pathLocale) ? pathLocale : defaultLocale;
};

const getBasename = () => {
  const pathname = window.location.pathname;
  const match = pathname.match(
    /^(\/[a-zA-Z]{2,3}(?:-[a-zA-Z]{2,3})?)?\/workplace/i,
  );
  return match ? match[0] : "/workplace";
};

const locale = getLocaleFromPath();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <I18nProvider initialLocale={locale}>
      <BrowserRouter basename={getBasename()}>
        <App />
      </BrowserRouter>
    </I18nProvider>
  </React.StrictMode>,
);
