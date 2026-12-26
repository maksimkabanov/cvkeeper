import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/i18n";
import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import AdminRoutes from "./features/admin/admin-routes";
import adminTexts from "./features/admin/locales/en.json";
import en from "./locales/en.json";
import { WorkplaceRoutes } from "./routes";

const render = (address: string, routes: ReactElement) =>
  renderToString(
    <MantineProvider>
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <MemoryRouter initialEntries={[address]}>{routes}</MemoryRouter>
      </I18nProvider>
    </MantineProvider>,
  );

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
      const unknown = render("/no-such-page", <WorkplaceRoutes isAdmin={false} />);
      expect(render(address, <WorkplaceRoutes isAdmin={false} />)).toBe(unknown);
      expect(render(address, <WorkplaceRoutes isAdmin />)).not.toBe(unknown);
    },
  );

  it("starts with the profiles for an admin too, without waiting for the admin chunk", () => {
    expect(render("/", <WorkplaceRoutes isAdmin />)).toBe(render("/", <WorkplaceRoutes isAdmin={false} />));
  });
});

describe("AdminRoutes", () => {
  const admin = (address: string) =>
    render(
      address,
      <Routes>
        <Route path="*" element={<AdminRoutes />} />
      </Routes>,
    );

  it("lists the pages at /admin", () => {
    const html = admin("/admin");
    for (const path of ["users", "plan-invitations", "plan-requests", "business-requests", "feedback"]) {
      expect(html).toContain(`href="/admin/${path}"`);
    }
  });

  it.each([
    ["steps", adminTexts.admin.steps.title],
    ["users", adminTexts.admin.users.title],
    ["plan-invitations", adminTexts.admin.invitations.title],
    ["plan-requests", adminTexts.admin.planRequests.title],
    ["business-requests", adminTexts.admin.businessRequests.title],
    ["feedback", adminTexts.admin.feedback.title],
  ])("opens /admin/%s with a way back", (path, title) => {
    const html = admin(`/admin/${path}`);
    expect(html).toContain(title);
    expect(html).toContain('href="/admin"');
  });
});
