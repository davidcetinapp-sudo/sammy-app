import { describe, expect, it } from "vitest";
import {
  confidenceFrom,
  dataLevelFor,
  interquartileRange,
  median,
} from "@/domain/prediction/stats";

describe("median", () => {
  it("returns 0 for an empty array", () => {
    expect(median([])).toBe(0);
  });
  it("returns the middle value for an odd-length array", () => {
    expect(median([3, 1, 2])).toBe(2);
  });
  it("averages the two middle values for an even-length array", () => {
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });
  it("is not skewed by a single outlier", () => {
    expect(median([10, 11, 12, 1000])).toBe(11.5);
  });
});

describe("interquartileRange", () => {
  it("is 0 for fewer than 2 values", () => {
    expect(interquartileRange([5])).toBe(0);
  });
  it("measures spread of a stable dataset as small", () => {
    expect(interquartileRange([60, 61, 59, 60, 62])).toBeLessThan(5);
  });
  it("measures spread of a volatile dataset as larger", () => {
    expect(interquartileRange([10, 90, 20, 80, 15])).toBeGreaterThan(20);
  });
});

describe("dataLevelFor", () => {
  it("classifies fewer than 3 samples as insufficient", () => {
    expect(dataLevelFor(0)).toBe("insufficient");
    expect(dataLevelFor(2)).toBe("insufficient");
  });
  it("classifies 3-9 samples as moderate", () => {
    expect(dataLevelFor(3)).toBe("moderate");
    expect(dataLevelFor(9)).toBe("moderate");
  });
  it("classifies 10+ samples as high", () => {
    expect(dataLevelFor(10)).toBe("high");
    expect(dataLevelFor(30)).toBe("high");
  });
});

describe("confidenceFrom", () => {
  it("is 0 with no samples", () => {
    expect(confidenceFrom(0, 60, 10)).toBe(0);
  });
  it("is higher for more, stable data than for little, volatile data", () => {
    const stable = confidenceFrom(14, 60, 5);
    const volatile = confidenceFrom(2, 60, 45);
    expect(stable).toBeGreaterThan(volatile);
  });
  it("never exceeds 0.95 even for a perfectly stable large sample", () => {
    expect(confidenceFrom(100, 60, 0)).toBeLessThanOrEqual(0.95);
  });
  it("never goes below 0.1 once there is at least one sample", () => {
    expect(confidenceFrom(1, 60, 1000)).toBeGreaterThanOrEqual(0.1);
  });
});
