// @vitest-environment happy-dom
import { useState } from "react";
import { I18nProvider } from "@repo/i18n";
import { AuthCard, type AuthCardProps, type AuthPage } from "@repo/ui/components/auth-card";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import en from "../locales/en.json";

const GOOD = "Correct4Horse";
const texts = en.authCard;
const input = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
const type = (name: string, value: string) => fireEvent.change(input(name), { target: { value } });
const submit = () => fireEvent.submit(document.querySelector("form")!);
const missed = () => document.querySelectorAll('[data-state="missed"]').length;

let open: (page: AuthPage) => void;
const show = (start: AuthPage, props: Partial<AuthCardProps> = {}) => {
  const handlers = {
    onSubmit: vi.fn<AuthCardProps["onSubmit"]>(async () => undefined),
    onVerifyEmail: vi.fn<AuthCardProps["onVerifyEmail"]>(async () => undefined),
    onResendCode: vi.fn<AuthCardProps["onResendCode"]>(async () => ({ checkSpam: false })),
    onForgotPassword: vi.fn<AuthCardProps["onForgotPassword"]>(async () => ({ checkSpam: false })),
    onResetPassword: vi.fn<AuthCardProps["onResetPassword"]>(async () => undefined),
  };
  const Host = () => {
    const [page, setPage] = useState(start);
    open = setPage;
    return <AuthCard {...handlers} {...props} page={page} onPageChange={setPage} />;
  };
  render(
    <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
      <Host />
    </I18nProvider>,
  );
  return handlers;
};

afterEach(cleanup);

it("shows a refusal, and another form keeps the email but neither the password nor the refusal", async () => {
  const { onSubmit } = show("login", { initialError: "Google refused" });
  await screen.findByText("Google refused");
  onSubmit.mockRejectedValueOnce(new Error("Wrong password"));
  type("username", "a@example.com");
  type("current-password", "secret1");
  fireEvent.click(screen.getByLabelText(texts.rememberMe));
  submit();
  await screen.findByText("Wrong password");
  expect(screen.queryByText("Google refused")).toBeNull();
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ email: "a@example.com", password: "secret1", rememberMe: true }),
    true,
  );

  // As "back" of the browser does
  act(() => open("register"));
  expect(screen.queryByText("Wrong password")).toBeNull();
  expect(input("username").value).toBe("a@example.com");
  act(() => open("login"));
  expect(input("current-password").value).toBe("");
});

it("signs up only with a good password, then sends the digits of the code", async () => {
  const { onSubmit, onVerifyEmail } = show("register");
  onSubmit.mockResolvedValueOnce({ checkSpam: true });
  type("name", "Ada");
  type("username", "a@example.com");
  type("new-password", "weak");
  expect(missed()).toBe(0);
  submit();
  await waitFor(() => expect(missed()).toBeGreaterThan(0));
  expect(onSubmit).not.toHaveBeenCalled();
  type("new-password", GOOD);
  submit();
  await screen.findByText(texts.checkSpam);
  type("one-time-code", "12 34 56");
  expect(input("one-time-code").value).toBe("123456");
  submit();
  await waitFor(() => expect(onVerifyEmail).toHaveBeenCalledWith("a@example.com", "123456", false));
});

it("resets a password that is repeated right, with a clean form after the email", async () => {
  const { onResetPassword } = show("forgot");
  type("username", "a@example.com");
  submit();
  await waitFor(() => expect(input("new-password")).not.toBeNull());
  type("one-time-code", "123456");
  type("new-password", "w");
  expect(missed()).toBe(0);
  type("new-password", GOOD);
  type("new-password-repeat", `${GOOD}!`);
  submit();
  await screen.findByText(texts.errorPasswordsDiffer);
  expect(onResetPassword).not.toHaveBeenCalled();
  type("new-password-repeat", GOOD);
  submit();
  await waitFor(() =>
    expect(onResetPassword).toHaveBeenCalledWith({
      email: "a@example.com",
      code: "123456",
      password: GOOD,
      rememberMe: false,
    }),
  );
});
