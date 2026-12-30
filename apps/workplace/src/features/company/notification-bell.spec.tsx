// @vitest-environment happy-dom
import { MantineProvider } from "@mantine/core";
import { NotificationsService } from "@repo/api-client";
import { I18nProvider } from "@repo/i18n";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "../../locales/en.json";
import { QueryProvider } from "../queries/query-provider";
import { NotificationBell } from "./notification-bell";
import { CompanyContext, type CompanyContextValue } from "./use-company";

const company = { status: { enabled: true, company: { role: "OWNER" } } } as unknown as CompanyContextValue;

let read: boolean[];
const list = vi.spyOn(NotificationsService, "notificationsControllerList");
const mark = vi.spyOn(NotificationsService, "notificationsControllerMarkRead");
beforeEach(() => {
  read = Array.from({ length: 60 }, () => false);
  list.mockReset().mockImplementation((async (limit = 50, cursor = "0") => {
    const start = Number(cursor);
    const items = read.slice(start, start + limit).map((isRead, index) => ({
      id: String(start + index),
      type: "REVISION_PROPOSED",
      createdAt: "2026-12-30T00:00:00.000Z",
      read: isRead,
      profile: { id: "p", title: `CV ${start + index}`, employeeName: "Ada" },
    }));
    const next = start + limit;
    return { items, unread: read.filter((one) => !one).length, nextCursor: next < read.length ? String(next) : null };
  }) as never);
  mark.mockReset().mockImplementation((async ({ ids }: { ids: string[] }) => {
    for (const id of ids) read[Number(id)] = true;
  }) as never);
});
afterEach(cleanup);

const show = () =>
  render(
    <MantineProvider env="test">
      <I18nProvider initialDictionary={en} loadDictionary={async () => en} initialLocale="en">
        <QueryProvider>
          <MemoryRouter>
            <CompanyContext.Provider value={company}>
              <NotificationBell />
            </CompanyContext.Provider>
          </MemoryRouter>
        </QueryProvider>
      </I18nProvider>
    </MantineProvider>,
  );
const bell = (count: number) =>
  screen.findByRole("button", { name: count ? `Notifications, new: ${count}` : en.company.bell.title });

it("counts all that is new and reaches the oldest of it", async () => {
  show();
  fireEvent.click(await bell(60));
  await screen.findByText(/CV 0 /);
  // Only what was shown is no longer new
  await bell(40);
  fireEvent.click(screen.getByRole("button", { name: en.lists.loadMore }));
  await screen.findByText(/CV 39 /);
  fireEvent.click(await screen.findByRole("button", { name: en.lists.loadMore }));
  await screen.findByText(/CV 59 /);
  await bell(0);
  await waitFor(() => expect(read).not.toContain(false));
});

it("says that the list did not load, not that there is nothing", async () => {
  show();
  const button = await bell(60);
  list.mockRejectedValue(new Error("away"));
  fireEvent.click(button);
  await screen.findByText(en.lists.loadMoreFailed, undefined, { timeout: 5_000 });
  expect(screen.queryByText(en.company.bell.empty)).toBeNull();
});
