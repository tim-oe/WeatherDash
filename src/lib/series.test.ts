import { describe, expect, it } from "vitest";

import { dailyRain, downsample, windBins } from "./series";

describe("series", () => {
  it("keeps the first and last sample when thinning a series", () => {
    const rows = [0, 1, 2, 3, 4];
    expect(downsample(rows, 3)).toEqual([0, 2, 4]);
    expect(downsample(rows, 10)).toEqual(rows);
  });

  it("averages wind into eight compass bins", () => {
    const bins = windBins([
      { windDirDeg: 0, windAvgMs: 2 },
      { windDirDeg: 350, windAvgMs: 4 },
      { windDirDeg: 90, windAvgMs: 6 },
    ]);
    expect(bins.find((bin) => bin.label === "N")?.value).toBe(3);
    expect(bins.find((bin) => bin.label === "E")?.value).toBe(6);
    expect(bins.find((bin) => bin.label === "S")?.value).toBe(0);
  });

  it("sums rain onto station days and leaves missing days at zero", () => {
    expect(
      dailyRain(
        [
          { day: "2026-01-14", rainDeltaMm: 1.5 },
          { day: "2026-01-14", rainDeltaMm: 0.5 },
          { day: "2026-01-16", rainDeltaMm: 2 },
        ],
        ["2026-01-14", "2026-01-15", "2026-01-16"],
      ),
    ).toEqual([
      { label: "01-14", value: 2 },
      { label: "01-15", value: 0 },
      { label: "01-16", value: 2 },
    ]);
  });
});
