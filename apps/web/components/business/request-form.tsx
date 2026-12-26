"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type SubmitEvent,
} from "react";
import type { AuthService } from "@repo/api-client";
import type { Locale } from "@repo/i18n";
import { Captcha, type CaptchaHandle } from "@repo/ui/components/captcha";
import { CaptchaError } from "@repo/ui/lib/captcha-token";
import { cn } from "@repo/ui/lib/utils";
import { COMPANY_PLANS, type CompanyLimit } from "../../lib/company-plans";
import type { resources } from "../../lib/i18n";
import { CONTACT_EMAIL } from "../../lib/legal";
import { buttonClass } from "../button-link";

type Texts = (typeof resources)["en"]["business"]["form"];
type Request = Parameters<
  typeof AuthService.businessRequestsControllerAddBusinessRequest
>[0];
type Task = NonNullable<Request["tasks"]>[number];
type Problem = "captcha" | "tooMany" | "failed";

/** The value of the choice "more than 300", which the server knows as no plan. */
const LARGER = "larger";

const FIELD =
  "mt-1.5 w-full rounded-lg border border-[#8a9a96] bg-white px-3 text-base outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/40";
const CHOICE =
  "flex cursor-pointer rounded-xl border border-border bg-white has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

const loadSiteKey = async (): Promise<string | null> => {
  const answer = await fetch("/api/auth/captcha");
  if (!answer.ok) throw new Error(`Captcha settings: ${answer.status}`);
  return ((await answer.json()) as { siteKey: string | null }).siteKey;
};

/** What was typed, without the fields left empty. */
function requestOf(form: HTMLFormElement, captchaToken?: string): Request {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const plan = text("plan");
  return {
    name: text("name"),
    email: text("email"),
    company: text("company"),
    website: text("website") || undefined,
    position: text("position") || undefined,
    comment: text("comment") || undefined,
    plan: plan === LARGER ? undefined : (plan as Request["plan"]),
    tasks: data.getAll("tasks") as Task[],
    captchaToken,
  };
}

function Field({
  label,
  optional,
  className,
  ...input
}: ComponentProps<"input"> & { label: string; optional?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="font-medium">
        {label}
        {optional && (
          <span className="font-normal text-muted-foreground">
            {" "}
            ({optional})
          </span>
        )}
      </label>
      <input id={id} className={cn(FIELD, "h-11")} {...input} />
    </div>
  );
}

/** Asks for a plan of a company; the answer comes by email. */
export function RequestForm({
  locale,
  texts,
  privacyHref,
}: {
  locale: Locale;
  texts: Texts;
  privacyHref: string;
}) {
  const [plan, setPlan] = useState<string>(COMPANY_PLANS[0].id);
  // The privacy policy says that Cloudflare's script loads only when the form is being filled in
  const [started, setStarted] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  const [sentTo, setSentTo] = useState<string>();
  const captcha = useRef<CaptchaHandle>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const commentId = useId();
  const sizeId = useId();

  useEffect(() => {
    if (sentTo) done.current?.focus();
  }, [sentTo]);

  const euros = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
  const numbers = new Intl.NumberFormat(locale);
  const chosen = COMPANY_PLANS.find(({ id }) => id === plan);
  const sizes = [
    ...COMPANY_PLANS.map(({ id, employees, price }) => ({
      id: id as string,
      label: texts.upTo.replace("{count}", String(employees)),
      price: texts.price.replace("{price}", euros.format(price)),
    })),
    { id: LARGER, label: texts.over, price: texts.byAgreement },
  ];

  const send = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setSending(true);
    setProblem(undefined);
    try {
      const token = await captcha.current?.getToken();
      const request = requestOf(form, token);
      const answer = await fetch("/api/auth/business-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept-Language": locale,
        },
        body: JSON.stringify(request),
      });
      if (answer.ok) return setSentTo(request.email);
      setProblem(
        answer.status === 403
          ? "captcha"
          : answer.status === 429
            ? "tooMany"
            : "failed",
      );
    } catch (error) {
      setProblem(error instanceof CaptchaError ? "captcha" : "failed");
    } finally {
      setSending(false);
    }
    // A token works once
    captcha.current?.reset();
  };

  const panel = "rounded-3xl bg-white p-5 shadow-sheet sm:p-8";

  if (sentTo) {
    return (
      <div className={cn(panel, "self-start")}>
        <h3
          ref={done}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight outline-none"
        >
          {texts.done}
        </h3>
        <p className="mt-3 text-lg leading-relaxed wrap-anywhere text-muted-foreground">
          {texts.doneText
            .replace("{contact}", CONTACT_EMAIL)
            .replace("{email}", () => sentTo)}
        </p>
        <button
          type="button"
          onClick={() => {
            setSentTo(undefined);
            setStarted(false);
          }}
          className="mt-5 font-medium text-primary underline underline-offset-4"
        >
          {texts.again}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void send(event)}
      onFocus={() => setStarted(true)}
      className={cn(panel, "space-y-8")}
    >
      <fieldset>
        <legend className="text-lg font-semibold">{texts.size}</legend>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {sizes.map(({ id, label, price }) => (
            <label
              key={id}
              htmlFor={`${sizeId}-${id}`}
              className={cn(
                CHOICE,
                "grid grid-cols-[1rem_1fr] items-baseline gap-x-3 p-3.5",
              )}
            >
              <input
                id={`${sizeId}-${id}`}
                type="radio"
                name="plan"
                value={id}
                checked={plan === id}
                onChange={() => setPlan(id)}
                className="size-4 self-center accent-primary outline-none"
              />
              <span className="font-semibold">{label}</span>
              <span className="col-start-2 text-muted-foreground">{price}</span>
            </label>
          ))}
        </div>
        {chosen && (
          <ul className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {Object.entries(chosen.limits).map(([limit, count]) => (
              <li key={limit}>
                {texts.includes[limit as CompanyLimit].replace(
                  "{count}",
                  numbers.format(count),
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-sm text-muted-foreground">{texts.priceNote}</p>
      </fieldset>

      <fieldset>
        <legend className="text-lg font-semibold">
          {texts.tasksTitle}{" "}
          <span className="text-base font-normal text-muted-foreground">
            ({texts.optional})
          </span>
        </legend>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {Object.entries(texts.tasks).map(([task, label]) => (
            <label
              key={task}
              className={cn(CHOICE, "items-center gap-2.5 px-3.5 py-2.5")}
            >
              <input
                type="checkbox"
                name="tasks"
                value={task}
                className="size-4 shrink-0 accent-primary outline-none"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label={texts.name}
          name="name"
          autoComplete="name"
          maxLength={200}
          required
        />
        <Field
          label={texts.email}
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
        />
        <Field
          label={texts.company}
          name="company"
          autoComplete="organization"
          maxLength={200}
          required
        />
        <Field
          label={texts.position}
          optional={texts.optional}
          name="position"
          autoComplete="organization-title"
          maxLength={200}
        />
        <Field
          label={texts.website}
          optional={texts.optional}
          name="website"
          inputMode="url"
          autoComplete="url"
          maxLength={200}
          className="sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <label htmlFor={commentId} className="font-medium">
            {texts.comment}{" "}
            <span className="font-normal text-muted-foreground">
              ({texts.optional})
            </span>
          </label>
          <p
            id={`${commentId}-hint`}
            className="mt-0.5 text-sm text-muted-foreground"
          >
            {texts.commentHint}
          </p>
          <textarea
            id={commentId}
            aria-describedby={`${commentId}-hint`}
            name="comment"
            rows={4}
            maxLength={2000}
            className={cn(FIELD, "py-2.5")}
          />
        </div>
      </div>

      <div>
        {started && (
          <Captcha ref={captcha} locale={locale} loadSiteKey={loadSiteKey} />
        )}
        <p role="alert" className="font-medium text-[#b42318]">
          {problem && texts[problem].replace("{contact}", CONTACT_EMAIL)}
        </p>
        <button
          type="submit"
          disabled={sending}
          className={buttonClass(
            "primary",
            "mt-3 w-full disabled:opacity-60 sm:w-auto",
          )}
        >
          {sending ? texts.sending : texts.submit}
        </button>
        <p className="mt-4 text-sm text-muted-foreground">
          {texts.privacy}{" "}
          <a
            href={privacyHref}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4"
          >
            {texts.privacyLink}
          </a>
        </p>
      </div>
    </form>
  );
}
