import axios, { AxiosError, AxiosHeaders } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { downloadAddress } from "../downloads/download-address";
import { PrintFailedError } from "./model/print-failed";
import { addPrint, printedResume } from "./print-resume";

vi.mock("../downloads/download-address", () => ({ downloadAddress: vi.fn() }));

const REQUEST = { templateId: "classic", data: {} };
const PDF = new Blob(["%PDF-"]);
const job = (status: string, problem?: string) => ({
  data: { id: "job-1", status, ...(problem && { problem }) },
});
const answer = (status: number, data?: unknown) =>
  new AxiosError("refused", undefined, undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    data,
    config: { headers: new AxiosHeaders() },
  });

const printResume = async () => {
  const added = await addPrint(REQUEST);
  return printedResume(added.id, added, () => {});
};

describe("a print", () => {
  const post = vi.spyOn(axios, "post");
  const get = vi.spyOn(axios, "get");

  beforeEach(() => {
    vi.useFakeTimers();
    post.mockReset().mockResolvedValue(job("QUEUED"));
    get.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  /** Lets the pauses between the requests pass. */
  const print = async () => {
    const result = printResume().then(
      ({ pdf }) => ({ pdf }),
      (error: unknown) => ({ error }),
    );
    await vi.runAllTimersAsync();
    return result;
  };

  it("waits for its turn and gets the PDF", async () => {
    get
      .mockResolvedValueOnce(job("QUEUED"))
      .mockResolvedValueOnce(job("DONE"))
      .mockResolvedValueOnce({ data: PDF });

    await expect(print()).resolves.toEqual({ pdf: PDF });

    expect(post).toHaveBeenCalledWith("/api/prints/jobs", REQUEST);
    expect(get.mock.calls.map(([url]) => url)).toEqual([
      "/api/prints/jobs/job-1",
      "/api/prints/jobs/job-1",
      "/api/prints/jobs/job-1/pdf",
    ]);
  });

  it("goes on after a reload without counting another one, and tells each state", async () => {
    get
      .mockResolvedValueOnce({ data: { ...job("QUEUED").data, secondsLeft: 40 } })
      .mockResolvedValueOnce(job("DONE"))
      .mockResolvedValueOnce({ data: PDF });
    const onWait = vi.fn();
    await expect(printedResume("job-1", undefined, onWait)).resolves.toMatchObject({ pdf: PDF });
    expect(post).not.toHaveBeenCalled();
    expect(onWait.mock.calls.map(([{ status, secondsLeft }]) => [status, secondsLeft])).toEqual([
      ["QUEUED", 40],
      ["DONE", undefined],
    ]);
  });

  it("opens the PDF at its address only while the API has it", async () => {
    get.mockResolvedValueOnce(job("DONE")).mockResolvedValueOnce({ data: PDF });
    const { open } = await printResume();

    get.mockRejectedValueOnce(answer(502)).mockResolvedValueOnce(job("DONE"));
    const opened = open();
    await vi.runAllTimersAsync();
    await opened;
    expect(downloadAddress).toHaveBeenCalledWith("/api/prints/jobs/job-1/pdf");

    get.mockRejectedValueOnce(answer(404));
    await expect(open()).rejects.toThrow();
    expect(downloadAddress).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("tells why the queue gave no PDF", async () => {
    get.mockResolvedValue(job("FAILED", "REFUSED"));
    await expect(print()).resolves.toEqual({
      error: new PrintFailedError("REFUSED"),
    });
  });

  it("survives a lost connection without counting the print twice", async () => {
    get
      .mockRejectedValueOnce(new AxiosError("Network Error"))
      .mockRejectedValueOnce(answer(502))
      .mockResolvedValueOnce(job("DONE"))
      .mockRejectedValueOnce(new AxiosError("Network Error"))
      .mockResolvedValueOnce({ data: PDF });

    await expect(print()).resolves.toEqual({ pdf: PDF });

    expect(post).toHaveBeenCalledTimes(1);
  });

  it("gives up when nothing answers any more", async () => {
    const error = new AxiosError("Network Error");
    get.mockRejectedValue(error);
    await expect(print()).resolves.toEqual({ error });
    expect(get).toHaveBeenCalledTimes(5);
  });

  it("never repeats the request that counts the print", async () => {
    post.mockRejectedValue(new AxiosError("Network Error"));
    await print();
    expect(post).toHaveBeenCalledTimes(1);
    expect(get).not.toHaveBeenCalled();
  });

  it("reads the refusal of a PDF, which comes as a blob", async () => {
    const body = { statusCode: 404, message: "Not Found" };
    get
      .mockResolvedValueOnce(job("DONE"))
      .mockRejectedValueOnce(answer(404, new Blob([JSON.stringify(body)])));
    await expect(print()).resolves.toMatchObject({
      error: { response: { data: body } },
    });
  });
});
