import { describe, expect, it } from "vitest";

import { chartScale, scaleText } from "./chart-scale";

describe("chart scale", () => {
  it("picks readable ticks that bracket the data", () => {
    const scale = chartScale(32, 78);
    expect(scale.step).toBe(20);
    expect(scale.ticks[0]).toBeLessThanOrEqual(32);
    expect(scale.ticks.at(-1)).toBeGreaterThanOrEqual(78);
    expect(scale.ticks).toEqual([20, 40, 60, 80]);
  });

  it("keeps a zero baseline when the series starts at zero", () => {
    expect(chartScale(0, 12).ticks[0]).toBe(0);
  });

  it("expands a flat series so the line is not stuck to the edge", () => {
    const scale = chartScale(70, 70);
    expect(scale.min).toBeLessThan(70);
    expect(scale.max).toBeGreaterThan(70);
  });

  it("formats tick labels from the step size", () => {
    expect(scaleText(1013, 2)).toBe("1013");
    expect(scaleText(1.5, 0.5)).toBe("1.5");
  });
});
