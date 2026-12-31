// @vitest-environment happy-dom
import { ProfileDataService, WaitingResultsService } from "@repo/api-client";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { useInfiniteList } from "../lists/infinite-list";
import type { ProfileDataSummary } from "../profile-data/model/types";
import { QueryProvider } from "../queries/query-provider";
import { useWaitingResults } from "./waiting-results-context";
import { WaitingResultsProvider } from "./waiting-results-provider";

const waiting = vi.spyOn(WaitingResultsService, "waitingResultsControllerFind");
const list = vi.spyOn(ProfileDataService, "profileDataControllerFindPage");
afterEach(cleanup);

function Cards() {
  const { reload } = useWaitingResults();
  const { items } = useInfiniteList<ProfileDataSummary>(["profiles", {}], () => ProfileDataService.profileDataControllerFindPage());
  return (
    <>
      <button onClick={() => void reload()}>again</button>
      {items?.map(({ id, editsReady }) => <p key={id}>{`${id} ${editsReady}`}</p>)}
    </>
  );
}

it("marks the profile in the list that is shown when its edits get ready", async () => {
  const answer = (status: string) => ({ tailorings: [{ id: "job", status, profile: { id: "a", title: "A", employee: null } }] });
  waiting.mockResolvedValue(answer("RUNNING") as never);
  list.mockResolvedValue({ items: ["a", "b"].map((id) => ({ id, editsReady: false })), nextCursor: null } as never);
  render(
    <QueryProvider>
      <MemoryRouter>
        <WaitingResultsProvider>
          <Cards />
        </WaitingResultsProvider>
      </MemoryRouter>
    </QueryProvider>,
  );
  await screen.findByText("a false");
  await waitFor(() => expect(waiting).toHaveBeenCalled());

  waiting.mockResolvedValue(answer("DONE") as never);
  screen.getByText("again").click();
  await screen.findByText("a true");
  expect(screen.getByText("b false")).toBeTruthy();
  expect(list).toHaveBeenCalledTimes(1);
});
