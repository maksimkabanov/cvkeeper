// @vitest-environment happy-dom
import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { ApiError, AuthService } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../locales/en.json";
import { QueryProvider } from "../queries/query-provider";
import { ChangeEmailForm } from "./change-email-form";
import { ChangePasswordForm } from "./change-password-form";
import { SetPasswordForm } from "./set-password-form";

const GOOD = "Correct4Horse";
const texts = en.account;
const refusal = (status: number) =>
  new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status, statusText: "", body: {} }, "refused");

const show = (form: ReactNode) =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>{form}</QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
const type = (name: string, value: string) =>
  fireEvent.change(document.querySelector(`input[name="${name}"]`)!, { target: { value } });
const valueOf = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]`)?.value;
const submit = () => fireEvent.submit(document.querySelector("form")!);
const missed = () => document.querySelectorAll('[data-state="missed"]').length;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ChangePasswordForm", () => {
  it("sends only a good password repeated right, and shows a wrong current one at its field", async () => {
    const change = vi.spyOn(AuthService, "authControllerChangePassword").mockRejectedValue(refusal(403));
    show(<ChangePasswordForm email="a@example.com" onClose={vi.fn()} />);
    type("current-password", "old");
    type("new-password", "short");
    type("new-password-repeat", "short");
    expect(missed()).toBe(0);
    submit();
    await waitFor(() => expect(missed()).toBeGreaterThan(0));

    type("new-password", GOOD);
    submit();
    await screen.findByText(texts.password.differ);
    expect(change).not.toHaveBeenCalled();

    type("new-password-repeat", GOOD);
    submit();
    await screen.findByText(texts.wrongPassword);
    expect(change).toHaveBeenCalledWith({ currentPassword: "old", newPassword: GOOD });
  });
});

describe("ChangeEmailForm", () => {
  it("keeps what was typed for the way back from the code, and sends only digits", async () => {
    const send = vi.spyOn(AuthService, "authControllerChangeEmail").mockResolvedValue({ checkSpam: false } as never);
    const confirm = vi.spyOn(AuthService, "authControllerConfirmEmailChange").mockRejectedValue(refusal(409));
    show(<ChangeEmailForm email="a@example.com" onChanged={vi.fn()} onClose={vi.fn()} />);
    type("current-password", "secret");
    type("new-email", "A@example.com ");
    submit();
    await screen.findByText(texts.email.same);
    expect(send).not.toHaveBeenCalled();

    type("new-email", "b@example.com");
    submit();
    await waitFor(() => expect(valueOf("one-time-code")).toBe(""));
    expect(send).toHaveBeenCalledWith({ newEmail: "b@example.com", currentPassword: "secret" });

    type("one-time-code", "12 34-56");
    expect(valueOf("one-time-code")).toBe("123456");
    submit();
    // Taken in the meantime: the first step is back, with the reason and the text
    await waitFor(() => expect(valueOf("new-email")).toBe("b@example.com"));
    expect(confirm).toHaveBeenCalledWith({ code: "123456" });
    await screen.findByText(texts.email.taken);
    submit();
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  });
});

describe("SetPasswordForm", () => {
  it("asks for the code, then marks what a weak password lacks only after an attempt", async () => {
    vi.spyOn(AuthService, "authControllerForgotPassword").mockResolvedValue({} as never);
    const reset = vi.spyOn(AuthService, "authControllerResetPassword").mockRejectedValue(refusal(400));
    show(<SetPasswordForm email="a@example.com" onSet={vi.fn()} onClose={vi.fn()} />);
    submit();
    await waitFor(() => expect(valueOf("new-password")).toBe(""));
    type("one-time-code", "123456");
    type("new-password", "weak");
    expect(missed()).toBe(0);
    submit();
    await waitFor(() => expect(missed()).toBeGreaterThan(0));
    expect(reset).not.toHaveBeenCalled();
    type("new-password", GOOD);
    submit();
    await screen.findByText(texts.email.invalidCode);
  });
});
