import { PreferencesService } from "@repo/api-client";
import { isLocale, type Locale } from "@repo/i18n";
import { parseArrangement, type Arrangement } from "../profile-data/model/arrange";
import { parsePrintChoice, type PrintChoice } from "../resumes/model/print-choice";

/** How the user likes the app: kept by the api, the same on every device. */
export type Preferences = {
  profileList: Arrangement;
  print: PrintChoice;
  /** Of the interface. Without one it is that of the site's link or the browser (`language.ts`). */
  language: Locale | undefined;
  /** Whether to ask before a change that readers of a shared resume see. */
  warnAboutReaders: boolean;
};

/** The app waits for the preferences to open; without an answer by then it opens with the defaults. */
export const LOAD_TIMEOUT_MS = 3_000;
/** Dragging over the colours makes a change with every move: only the last one is sent. */
export const SAVE_DELAY_MS = 400;
/** A save without an answer must not hold back the later ones. */
export const SAVE_TIMEOUT_MS = 10_000;

const parsed = (stored?: { [part in keyof Preferences]: unknown }): Preferences => ({
  profileList: parseArrangement(stored?.profileList),
  print: parsePrintChoice(stored?.print),
  language: typeof stored?.language === "string" && isLocale(stored.language) ? stored.language : undefined,
  warnAboutReaders: stored?.warnAboutReaders !== false,
});

let current = parsed();
/**
 * Whether `current` started from what the api keeps. If not, only the
 * single values are saved: any other part is stored as a whole, so one built
 * on the defaults would wipe it.
 */
let loaded = false;
const SINGLE_VALUES: (keyof Preferences)[] = ["language", "warnAboutReaders"];
/** Whether a load has ended since the last sign-out, also without an answer: until then a choice has no account. */
let opened = false;
let unsent: Partial<Preferences> = {};
let timer: ReturnType<typeof setTimeout> | undefined;
/** Saves go one after another, or an older one could arrive last. */
let saving: Promise<void> = Promise.resolve();
/** Raised by every load: what belongs to an earlier one is dropped. */
let session = 0;

/** The promise, or `undefined` when it fails or takes longer than `ms`. */
export async function within<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  let limit: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<undefined>((resolve) => {
    limit = setTimeout(() => resolve(undefined), ms);
  });
  const answer = await Promise.race([promise.catch(() => undefined), late]);
  clearTimeout(limit);
  return answer;
}

/** The changes that wait to be sent, which no longer wait after this. */
function takeUnsent(): Partial<Preferences> | undefined {
  clearTimeout(timer);
  const changes = unsent;
  unsent = {};
  return Object.keys(changes).length > 0 ? changes : undefined;
}

/**
 * Loads the preferences of the user who has signed in, in place of those of
 * the one before. Never rejects: without them the app works with the defaults.
 * A language picked on the sign-in form is a choice of who signs in there: it
 * takes the place of the stored one. `formLanguage`, the one the form was
 * shown in, is no choice: only an account without a language keeps it.
 */
export async function loadPreferences(formLanguage?: Locale): Promise<void> {
  const own = ++session;
  const picked = opened ? undefined : current.language;
  takeUnsent();
  current = { ...parsed(), language: picked };
  loaded = false;
  opened = false;
  const stored = await within(PreferencesService.preferencesControllerFind(), LOAD_TIMEOUT_MS);
  if (own !== session) return;
  // Picked before this load, or while it ran
  const { language } = current;
  if (stored) current = parsed(stored);
  loaded = stored !== undefined;
  opened = true;
  if (language && language !== stored?.language) setPreference("language", language);
  else if (loaded && !current.language && formLanguage) setPreference("language", formLanguage);
}

/** The user has signed out: what is chosen from now on is not theirs. */
export function forgetPreferences(): void {
  session++;
  takeUnsent();
  current = parsed();
  loaded = false;
  opened = false;
}

export function preferenceOf<K extends keyof Preferences>(part: K): Preferences[K] {
  return current[part];
}

/** Changes a part as a whole. A failed save is not shown: the choice holds until the page is closed. */
export function setPreference<K extends keyof Preferences>(part: K, value: Preferences[K]): void {
  current = { ...current, [part]: value };
  if (!loaded && !(opened && SINGLE_VALUES.includes(part))) return;
  unsent = { ...unsent, [part]: value };
  clearTimeout(timer);
  timer = setTimeout(save, SAVE_DELAY_MS);
}

function save(): void {
  const changes = takeUnsent();
  const own = session;
  if (!changes) return;
  saving = saving.then(async () => {
    if (own !== session) return;
    await within(PreferencesService.preferencesControllerUpdate(changes), SAVE_TIMEOUT_MS);
  });
}

/**
 * Sends the changes that wait at once, before the page or the session ends.
 * Not with the client: only a `keepalive` request outlives its page.
 */
export function flushPreferences(): void {
  const changes = takeUnsent();
  if (!changes) return;
  void fetch("/api/preferences", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
    keepalive: true,
  }).catch(() => undefined);
}
