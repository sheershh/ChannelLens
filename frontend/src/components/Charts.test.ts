import { describe, expect, it } from "vitest";
import { niceMax } from "./Charts";

describe("niceMax", () => {
  it("rounds up to a tidy value close to the maximum", () => {
    expect(niceMax(525_900)).toBe(600_000);
    expect(niceMax(379_200_000)).toBe(400_000_000);
    expect(niceMax(1_000)).toBe(1_000);
    expect(niceMax(1_050)).toBeCloseTo(1_200);
  });
  it("never returns zero", () => expect(niceMax(0)).toBe(1));
});
