import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

/** Which page answers, and which link its head is made for. */
const answerTo = (path: string) => {
  const { headers } = proxy(new NextRequest(`https://site.example${path}`));
  const rewrite = headers.get("x-middleware-rewrite");
  return {
    page: rewrite && new URL(rewrite).pathname,
    link: headers.get("x-middleware-request-x-shared-resume"),
    robots: headers.get("x-robots-tag"),
  };
};

const robots = "noindex, nofollow";

describe("pages behind a link", () => {
  it.each([
    [
      "/r/2Syf4M7oT8FUSCoe-_x1Zw",
      { page: "/en/r", link: "2Syf4M7oT8FUSCoe-_x1Zw", robots },
    ],
    [
      "/r/jane-doe/backend",
      { page: "/en/r", link: "jane-doe~backend", robots },
    ],
    // The preview of an offer tells nothing of it
    ["/o/2Syf4M7oT8FUSCoe-_x1Zw", { page: "/en/o", link: null, robots }],
  ])("%s is one page that is not indexed", (path, answer) => {
    expect(answerTo(path)).toEqual(answer);
  });

  it.each(["/r/jane-doe/backend/more", "/o/jane-doe/backend"])(
    "%s is no link",
    (path) => {
      expect(answerTo(path).robots).toBeNull();
    },
  );
});
