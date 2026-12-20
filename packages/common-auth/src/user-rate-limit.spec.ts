import { describe, expect, it } from "vitest";

import { UserRateLimiter } from "./user-rate-limit";

describe("UserRateLimiter", () => {
  const clock = (start = 0) => {
    let now = start;
    return { now: () => now, advance: (ms: number) => (now += ms) };
  };

  it("allows the limit and refuses the next request with the seconds left", () => {
    const time = clock();
    const limiter = new UserRateLimiter(3, 60_000, time.now);
    expect([1, 2, 3].map(() => limiter.take("a"))).toEqual([0, 0, 0]);
    time.advance(15_500);
    expect(limiter.take("a")).toBe(45);
  });

  it("counts each user apart", () => {
    const limiter = new UserRateLimiter(1, 60_000, clock().now);
    expect(limiter.take("a")).toBe(0);
    expect(limiter.take("b")).toBe(0);
    expect(limiter.take("a")).toBeGreaterThan(0);
  });

  it("starts anew once the window has passed", () => {
    const time = clock(1_000);
    const limiter = new UserRateLimiter(1, 60_000, time.now);
    limiter.take("a");
    expect(limiter.take("a")).toBeGreaterThan(0);
    time.advance(60_000);
    expect(limiter.take("a")).toBe(0);
  });
});
