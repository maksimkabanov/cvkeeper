import { ClientErrorsService } from "@repo/api-client";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { forgetSentReports, reportError } from "./report-error";

vi.mock("@repo/api-client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ClientErrorsService: { clientErrorsControllerReport: vi.fn() },
}));

const send = vi.mocked(ClientErrorsService.clientErrorsControllerReport);

const ownError = (line: number) => {
  const error = new TypeError("boom");
  error.stack = `TypeError: boom\n    at Editor (https://cvkeeper.example/workplace/assets/index-abc.js:${line}:5)`;
  return error;
};

describe("reportError", () => {
  beforeAll(() => {
    vi.stubGlobal("window", {
      location: {
        origin: "https://cvkeeper.example",
        pathname: "/en/workplace/profiles/0f8a6c2e-1b2c",
      },
    });
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    forgetSentReports();
    send.mockReset();
    send.mockResolvedValue(undefined);
  });

  it("sends the report with the page as a pattern", () => {
    reportError(ownError(1), "render");
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        app: "workplace",
        type: "TypeError",
        message: "boom",
        operation: "render",
        route: "/profiles/:id",
      }),
    );
  });

  it("sends the same error once", () => {
    reportError(ownError(1), "render");
    reportError(ownError(1), "render");
    reportError(ownError(2), "render");
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("sends at most 20 reports from one page", () => {
    for (let line = 1; line <= 30; line += 1)
      reportError(ownError(line), "error");
    expect(send).toHaveBeenCalledTimes(20);
  });

  it("waits for the connection to come back, and names the page of the error", () => {
    const addEventListener = vi.fn();
    vi.stubGlobal("navigator", { onLine: false });
    vi.stubGlobal("window", { ...window, addEventListener });
    try {
      reportError(ownError(1), "print");
      expect(send).not.toHaveBeenCalled();
      const [event, listener] = addEventListener.mock.calls[0] as [
        string,
        () => void,
      ];
      expect(event).toBe("online");
      vi.stubGlobal("window", { ...window, location: { ...window.location, pathname: "/workplace/links" } });
      listener();
      expect(send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ route: "/profiles/:id" }));
    } finally {
      vi.stubGlobal("navigator", { onLine: true });
    }
  });

  it("does not throw when sending fails", async () => {
    send.mockRejectedValue(new Error("offline"));
    expect(() => reportError(ownError(1), "error")).not.toThrow();
    await Promise.resolve();
  });

  it("sends nothing for a failed request", async () => {
    const { AxiosError } = await import("axios");
    reportError(new AxiosError("Network Error"), "unhandled-rejection");
    expect(send).not.toHaveBeenCalled();
  });
});
