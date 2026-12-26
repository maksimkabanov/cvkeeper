type WidgetOptions = {
  sitekey: string;
  appearance: "interaction-only";
  size: "flexible";
  theme: "light";
  language: string;
  callback: (token: string) => void;
  "error-callback": () => void;
  "expired-callback": () => void;
  "before-interactive-callback": () => void;
  "after-interactive-callback": () => void;
};

export type Turnstile = {
  render: (
    container: HTMLElement,
    options: WidgetOptions,
  ) => string | undefined;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

// Cloudflare requires this exact address: the script must not be self-hosted
const SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let loading: Promise<Turnstile> | null = null;

/** Loads Cloudflare's script once; after a failure the next call tries again. */
export function loadTurnstile(): Promise<Turnstile> {
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      loading = null;
      script.remove();
      reject(new Error("Could not load Turnstile"));
    };
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : fail();
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}
