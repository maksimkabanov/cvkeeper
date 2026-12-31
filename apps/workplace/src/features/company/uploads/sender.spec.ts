import { ApiError } from "@repo/api-client";
import { describe, expect, it, vi } from "vitest";
import { createSender, type Outgoing } from "./sender";

const max = { resume: 100, json: 10 };
const named = (name: string, size = 1) => new File(["x".repeat(size)], name);

const refusal = (status: number, body: unknown = {}) =>
  new ApiError({ method: "POST", url: "" }, { url: "", ok: false, status, statusText: "", body }, "");

/** A sender whose requests end when the test says so. */
function setUp() {
  const requests: { name: string; ok: () => void; fail: (error: unknown) => void }[] = [];
  let files: Outgoing[] = [];
  let sent = 0;
  const sender = createSender({
    send: ({ name }) => new Promise<void>((ok, fail) => requests.push({ name, ok, fail })),
    onChange: (now, count) => {
      files = now;
      sent = count;
    },
    onAnswer: () => undefined,
  });
  const stop = sender.start();
  const shown = () => files.map(({ file, state, problem }) => [file.name, state, problem?.key]);
  return { sender, requests, shown, stop, sent: () => sent };
}

describe("createSender", () => {
  it("sends three at a time, and the next one after each answer", async () => {
    const { sender, requests } = setUp();
    sender.add(["1", "2", "3", "4", "5"].map((name) => named(`${name}.pdf`)), max);
    expect(requests).toHaveLength(3);
    requests[0].ok();
    await vi.waitFor(() => expect(requests.map(({ name }) => name)).toEqual(["1.pdf", "2.pdf", "3.pdf", "4.pdf"]));
  });

  it("keeps bad files out without a request and sends the others", () => {
    const { sender, requests, shown } = setUp();
    sender.add([named("a.odt"), named("big.json", 11), named("ok.pdf", 11), named("ok.DOCX"), named("old.doc")], max);
    // How to save a file of the old Word is told by the api
    expect(requests.map(({ name }) => name)).toEqual(["ok.pdf", "ok.DOCX", "old.doc"]);
    expect(shown().slice(0, 2)).toEqual([
      ["a.odt", "refused", "type"],
      ["big.json", "refused", "tooLarge"],
    ]);
  });

  it("refuses JSON where it is not taken", () => {
    const { sender, requests, shown } = setUp();
    sender.add([named("a.json"), named("b.pdf")], { resume: 100 });
    expect(requests.map(({ name }) => name)).toEqual(["b.pdf"]);
    expect(shown()[0]).toEqual(["a.json", "refused", "type"]);
  });

  it("does not try the other resumes after a limit, but goes on with JSON", async () => {
    const { sender, requests, shown } = setUp();
    sender.add(["1.pdf", "2.pdf", "3.pdf", "4.docx", "5.json"].map((name) => named(name)), max);
    requests[0].fail(refusal(403, { code: "LIMIT_REACHED", metric: "parses", limit: 5 }));
    await vi.waitFor(() => expect(requests.slice(-1)[0].name).toBe("5.json"));
    expect(shown()[3]).toEqual(["4.docx", "refused", "limit"]);
  });

  it("does not stop the others for one unreadable file, and does not offer to send it again", async () => {
    const { sender, requests, shown } = setUp();
    sender.add([named("1.pdf"), named("2.pdf")], max);
    requests[0].fail(refusal(422, { code: "WRONG_FORMAT" }));
    requests[1].fail(new TypeError("Failed to fetch"));
    await vi.waitFor(() => expect(shown().map(([, state]) => state)).toEqual(["refused", "refused"]));
    sender.retry();
    expect(requests.map(({ name }) => name)).toEqual(["1.pdf", "2.pdf", "2.pdf"]);
  });

  it("counts what is sent until all is, and then anew", async () => {
    const { sender, requests, sent } = setUp();
    sender.add([named("1.pdf"), named("2.pdf"), named("3.pdf")], max);
    requests[0].ok();
    await vi.waitFor(() => expect(sent()).toBe(1));
    sender.add([named("4.pdf")], max);
    requests[1].fail(refusal(422, { code: "WRONG_FORMAT" }));
    requests[2].ok();
    requests[3].ok();
    await vi.waitFor(() => expect(sent()).toBe(3));
    sender.add([named("5.pdf")], max);
    expect(sent()).toBe(0);
  });

  it("starts no more files once the page is left", async () => {
    const { sender, requests, stop } = setUp();
    sender.add(["1", "2", "3", "4"].map((name) => named(`${name}.pdf`)), max);
    stop();
    requests[0].ok();
    await new Promise((resolve) => setTimeout(resolve));
    expect(requests).toHaveLength(3);
  });
});
