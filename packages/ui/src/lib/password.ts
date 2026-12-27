// The rules of a new password, as `api` requires them (`src/auth/new-password.ts`): change both together.

export const PASSWORD_MIN_LENGTH = 8;

/** The server cannot check what is longer. */
const PASSWORD_MAX_BYTES = 72;

/** Three digits in order, up or down. */
const DIGITS_IN_ORDER = /012|123|234|345|456|567|678|789|987|876|765|654|543|432|321|210/;

/** What a new password needs, in the order it is shown. */
export const PASSWORD_REQUIREMENTS = {
  length: (password: string) => [...password].length >= PASSWORD_MIN_LENGTH,
  uppercase: (password: string) => /\p{Lu}/u.test(password),
  lowercase: (password: string) => /\p{Ll}/u.test(password),
  digit: (password: string) => /\d/.test(password) && !DIGITS_IN_ORDER.test(password),
};

export const meetsPasswordRequirements = (password: string): boolean =>
  Object.values(PASSWORD_REQUIREMENTS).every((isMet) => isMet(password));

/** Whether the server refuses it as a new password. Letters other than Latin take two bytes and more. */
export const isPasswordTooLong = (password: string): boolean =>
  new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES;
