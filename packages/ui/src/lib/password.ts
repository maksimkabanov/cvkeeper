/** As `auth` requires (`new-password.ts`): it cannot check what is longer. */
const PASSWORD_MAX_BYTES = 72;

/** Whether `auth` refuses it as a new password. Letters other than Latin take two bytes and more. */
export const isPasswordTooLong = (password: string): boolean =>
  new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES;
