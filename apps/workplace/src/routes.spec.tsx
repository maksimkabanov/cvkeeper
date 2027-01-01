import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import { type ReactElement, Suspense } from "react";
import { Writable } from "node:stream";
import { renderToPipeableStream, renderToString } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue } from "./components/auth-guard";
import AdminRoutes from "./features/admin/admin-routes";
import { ADMIN_SECTIONS } from "./features/admin/admin-sections";
import adminTexts from "./features/admin/locales/en.json";
import { QueryProvider } from "./features/queries/query-provider";
import en from "./locales/en.json";
import { WorkplaceRoutes } from "./routes";

const admin = { accountId: "1", isAdmin: true, ofCompany: false } as AuthContextValue;

const page = (address: string, routes: ReactElement) => (
  <MantineProvider>
    <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
      <AuthContext.Provider value={admin}>
        <QueryProvider>
          <MemoryRouter initialEntries={[address]}>{routes}</MemoryRouter>
        </QueryProvider>
      </AuthContext.Provider>
    </I18nProvider>
  </MantineProvider>
);

const shell = (
  <>
    <i>user menu</i>
    <Suspense>
      <Outlet />
    </Suspense>
  </>
);

const render = (address: string, isAdmin: boolean) =>
  renderToString(page(address, <WorkplaceRoutes isAdmin={isAdmin} shell={shell} />));

/** With the code of the page, which is loaded lazily. */
const renderLoaded = (address: string, routes: ReactElement) =>
  new Promise<string>((resolve, reject) => {
    let html = "";
    const out = new Writable({
      write(chunk, _encoding, done) {
        html += String(chunk);
        done();
      },
      final(done) {
        resolve(html);
        done();
      },
    });
    const { pipe } = renderToPipeableStream(page(address, routes), { onAllReady: () => pipe(out), onError: reject });
  });

describe("WorkplaceRoutes", () => {
  it.each([
    "/admin",
    "/admin/users",
    "/admin/plan-invitations",
    "/admin/plan-requests",
    "/admin/business-requests",
    "/admin/feedback",
    "/admin/steps",
  ])(
    "treats %s as an unknown address unless the user is an admin",
    (address) => {
      const unknown = render("/no-such-page", false);
      expect(render(address, false)).toBe(unknown);
      expect(render(address, true)).not.toBe(unknown);
    },
  );

  it("shows an admin page without the menu of the user", () => {
    expect(render("/admin/users", true)).not.toContain("user menu");
    expect(render("/account", true)).toContain("user menu");
  });

  it("starts with the profiles for an admin too, without waiting for the admin chunk", () => {
    expect(render("/", true)).toBe(render("/", false));
  });
});

describe("an unknown address", () => {
  it.each([
    ["/no-such-page", false, true],
    ["/profiles/1/no-such-page", false, true],
    ["/no-such-page", true, true],
    ["/admin/no-such-page", true, false],
  ])("%s (admin: %s) says so, with a menu around", async (address, isAdmin, ofUser) => {
    const html = await renderLoaded(address, <WorkplaceRoutes isAdmin={isAdmin} shell={shell} />);
    expect(html).toContain(en.notFoundPage.title);
    expect(html.includes("user menu")).toBe(ofUser);
  });

  it.each(["/resumes", "/resumes/1", "/templates"])("does not count %s, a page the app once had", (address) => {
    expect(render(address, false)).toBe(render("/", false));
  });
});

describe("AdminRoutes", () => {
  it.each([
    ["steps", adminTexts.admin.steps.title],
    ["users", adminTexts.admin.users.title],
    ["plan-invitations", adminTexts.admin.invitations.title],
    ["plan-requests", adminTexts.admin.planRequests.title],
    ["business-requests", adminTexts.admin.businessRequests.title],
    ["feedback", adminTexts.admin.feedback.title],
  ])("opens /admin/%s, with every section in the menu", async (path, title) => {
    const html = await renderLoaded(
      `/admin/${path}`,
      <Routes>
        <Route path="*" element={<AdminRoutes shell={shell} />} />
      </Routes>,
    );
    expect(html).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`));
    for (const { path: other } of ADMIN_SECTIONS) expect(html).toContain(`href="/admin/${other}"`);
    expect(html).toMatch(new RegExp(`<a aria-current="page"[^>]*href="/admin/${path}"`));
  });
});
