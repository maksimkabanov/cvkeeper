import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { createTokenSource } from "../lib/captcha-token";
import { loadTurnstile } from "../lib/turnstile-script";

export type CaptchaHandle = {
  /**
   * The token to send with the form, `undefined` when the captcha is
   * off. Rejects with `CaptchaError`.
   */
  getToken: () => Promise<string | undefined>;
  /** Starts over: after a failure, or once the token has been sent. */
  reset: () => void;
};

/**
 * Cloudflare Turnstile. It checks the browser unseen and shows a checkbox only
 * to visitors it doubts. Mount it only where it is needed: that is what loads
 * the script.
 */
export function Captcha({
  ref,
  locale,
  loadSiteKey,
}: {
  ref: Ref<CaptchaHandle>;
  /** Of the page around it. */
  locale: string;
  /** `null` when the captcha is off. Keep the same function between renders: a new one starts the check over. */
  loadSiteKey: () => Promise<string | null | undefined>;
}) {
  const container = useRef<HTMLDivElement>(null);
  const resetWidget = useRef<(() => void) | null>(null);
  const [source] = useState(() => createTokenSource());
  const [attempt, setAttempt] = useState(0);
  const [visible, setVisible] = useState(false);

  useImperativeHandle(
    ref,
    () => ({
      getToken: source.get,
      reset: () => {
        source.reset();
        // Without a widget the settings or the script did not load: try again
        if (resetWidget.current) resetWidget.current();
        else setAttempt((n) => n + 1);
      },
    }),
    [source],
  );

  useEffect(() => {
    let unmounted = false;
    let remove: (() => void) | undefined;

    const start = async () => {
      const siteKey = await loadSiteKey();
      if (unmounted) return;
      if (!siteKey) return source.ready(undefined);

      const turnstile = await loadTurnstile();
      if (unmounted || !container.current) return;
      const id = turnstile.render(container.current, {
        sitekey: siteKey,
        appearance: "interaction-only",
        size: "flexible",
        theme: "light",
        language: locale,
        callback: source.ready,
        "error-callback": source.fail,
        // The widget gets a new token by itself
        "expired-callback": source.reset,
        "before-interactive-callback": () => setVisible(true),
        "after-interactive-callback": () => setVisible(false),
      });
      if (!id) return source.fail();
      resetWidget.current = () => turnstile.reset(id);
      remove = () => turnstile.remove(id);
    };
    start().catch(() => {
      if (!unmounted) source.fail();
    });

    return () => {
      unmounted = true;
      resetWidget.current = null;
      remove?.();
      source.reset();
    };
  }, [source, locale, attempt, loadSiteKey]);

  // While nothing is shown, take no space between the fields of the form
  return <div ref={container} className={visible ? undefined : "mb-0!"} />;
}
