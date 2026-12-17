import { TextInput } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";

/**
 * The account's email, read-only, as the first field of every form that asks
 * for its password. Password managers take it as the login the password belongs
 * to, so they fill in and update the right entry. It is visible because some of
 * them skip hidden fields.
 */
export function AccountEmailField({ email }: { email?: string }) {
  const { tr } = useProfileT();
  if (!email) return null;
  return (
    <TextInput
      variant="filled"
      type="email"
      name="username"
      label={tr("account.email.current")}
      autoComplete="username"
      value={email}
      readOnly
    />
  );
}
