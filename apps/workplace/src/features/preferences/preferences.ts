import { PreferencesService } from "@repo/api-client";
import { parseArrangement, type Arrangement } from "../profile-data/model/arrange";
import { parsePrintChoice, type PrintChoice } from "../resumes/model/print-choice";

/** How the user likes the app: kept by the api, the same on every device. */
export type Preferences = {
  profileList: Arrangement;
  print: PrintChoice;
};

/** The app waits for the preferences to open; without an answer by then it opens with the defaults. */
export const LOAD_TIMEOUT_MS = 3_000;
/** Dragging over the colours makes a change with every move: only the last one is sent. */
export const SAVE_DELAY_MS = 400;
/** A save without an answer must not hold back the later ones. */
export const SAVE_TIMEOUT_MS = 10_000;

const parsed = (stored?: { profileList: unknown; print: unknown }): Preferences => ({
  profileList: parseArrangement(stored?.profileList),
  print: parsePrintChoice(stored?.print),
});

let current = parsed();
/**
 * Whether `current` started from what the api keeps. If not, nothing is saved:
 * a part is stored as a whole, so one built on the defaults would wipe it.
 */
let loaded = false;
let unsent: Partial<Preferences> = {};
let timer: ReturnType<typeof setTimeout> | undefined;
/** Saves go one after another, or an older one could arrive last. */
let saving: Promise<void> = Promise.resolve();
/** Raised by every load: what belongs to an earlier one is dropped. */
let session = 0;

/** The promise, or `undefined` when it fails or takes longer than `ms`. */
async function within<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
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
 */
export async function loadPreferences(): Promise<void> {
  const own = ++session;
  takeUnsent();
  current = parsed();
  loaded = false;
  const stored = await within(PreferencesService.preferencesControllerFind(), LOAD_TIMEOUT_MS);
  if (own !== session || !stored) return;
  current = parsed(stored);
  loaded = true;
}

export function preferenceOf<K extends keyof Preferences>(part: K): Preferences[K] {
  return current[part];
}

/** Changes a part as a whole. A failed save is not shown: the choice holds until the page is closed. */
export function setPreference<K extends keyof Preferences>(part: K, value: Preferences[K]): void {
  current = { ...current, [part]: value };
  if (!loaded) return;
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
