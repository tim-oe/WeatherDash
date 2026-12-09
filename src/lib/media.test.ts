import { chmod, mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { archivedPictureDates, contained, currentImageFile, loosePictureDates, mediaRoot, parseByteRange, pictureClock, pictureFile, picturesOnDate, readablePictureIds, recentVideoStamps, videoDates, videoFile } from "./media";

describe("media layout", () => {
  it("places the current still and a yearly video under the backup root", () => {
    const root = "/mnt/weather";
    expect(currentImageFile(root)).toBe(path.resolve(root, "pix/current.jpg"));
    expect(videoFile(root, "2026-01-15")).toBe(path.resolve(root, "vid/2026/2026-01-15.mp4"));
  });

  it("rejects a date that is not YYYY-MM-DD and a path that leaves the root", () => {
    expect(() => videoFile("/mnt/weather", "../2026-01-01")).toThrow(/YYYY-MM-DD/);
    expect(() => contained("/mnt/weather", "/mnt/weather/../secret")).toThrow(/escapes/);
  });

  it("parses byte ranges", () => {
    expect(parseByteRange("bytes=0-99", 1000)).toEqual({ start: 0, end: 99 });
    expect(parseByteRange("bytes=900-", 1000)).toEqual({ start: 900, end: 999 });
    expect(parseByteRange("bytes=-100", 1000)).toEqual({ start: 900, end: 999 });
    expect(parseByteRange("bytes=1000-", 1000)).toBe("invalid");
  });

  it("uses MEDIA_HOST_PATH when MEDIA_ROOT is not on this machine", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "weatherdash-host-"));
    const previousRoot = process.env.MEDIA_ROOT;
    const previousHost = process.env.MEDIA_HOST_PATH;
    process.env.MEDIA_ROOT = path.join(root, "missing");
    process.env.MEDIA_HOST_PATH = root;
    try {
      expect(mediaRoot()).toBe(root);
    } finally {
      process.env.MEDIA_ROOT = previousRoot;
      process.env.MEDIA_HOST_PATH = previousHost;
    }
  });

  it("finds a still in the loose folder, the year folder, or a month folder", async () => {
    const id = "2026-01-15-14-05-02";
    const loose = await mkdtemp(path.join(tmpdir(), "weatherdash-loose-"));
    await mkdir(path.join(loose, "pix"), { recursive: true });
    await writeFile(path.join(loose, "pix", `${id}.jpg`), "loose");
    expect(pictureFile(loose, id)).toBe(path.resolve(loose, "pix", `${id}.jpg`));

    const year = await mkdtemp(path.join(tmpdir(), "weatherdash-year-"));
    await mkdir(path.join(year, "pix/2026"), { recursive: true });
    await writeFile(path.join(year, "pix/2026", `${id}.jpg`), "year");
    expect(pictureFile(year, id)).toBe(path.resolve(year, "pix/2026", `${id}.jpg`));

    const month = await mkdtemp(path.join(tmpdir(), "weatherdash-month-"));
    await mkdir(path.join(month, "pix/2026/01"), { recursive: true });
    await writeFile(path.join(month, "pix/2026/01", `${id}.jpg`), "month");
    expect(pictureFile(month, id)).toBe(path.resolve(month, "pix/2026/01", `${id}.jpg`));
    expect(() => pictureFile(loose, "not-a-stamp")).toThrow(/YYYY-MM-DD-HH-MM-SS/);
    expect(pictureClock(id)).toBe("2:05 PM");
  });

  it("lists one day's pictures from every layout and the dates around them", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "weatherdash-days-"));
    await mkdir(path.join(root, "pix/2026/01"), { recursive: true });
    await writeFile(path.join(root, "pix/2026-12-08-00-03-02.jpg"), "a");
    await writeFile(path.join(root, "pix/2026-12-08-00-08-02.jpg"), "b");
    await writeFile(path.join(root, "pix/current.jpg"), "now");
    await writeFile(path.join(root, "pix/2026/2026-09-22-00-03-02.jpg"), "c");
    await writeFile(path.join(root, "pix/2026/01/2026-01-02-09-00-00.jpg"), "d");
    await writeFile(path.join(root, "pix/2026-09-22-02-03-02.jpg"), "late");
    expect(await picturesOnDate(root, "2026-12-08")).toEqual(["2026-12-08-00-03-02", "2026-12-08-00-08-02"]);
    expect(await picturesOnDate(root, "2026-09-22")).toEqual(["2026-09-22-00-03-02", "2026-09-22-02-03-02"]);
    expect(await picturesOnDate(root, "2026-01-02")).toEqual(["2026-01-02-09-00-00"]);
    expect(await loosePictureDates(root)).toEqual(["2026-09-22", "2026-12-08"]);
    expect(await archivedPictureDates(root, "2026", "09")).toEqual(["2026-09-22"]);
    expect(await archivedPictureDates(root, "2026", "01")).toEqual(["2026-01-02"]);
    await expect(picturesOnDate(root, "yesterday")).rejects.toThrow(/YYYY-MM-DD/);
  });

  it("skips a still the process cannot open", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "weatherdash-read-"));
    await mkdir(path.join(root, "pix"), { recursive: true });
    const openId = "2026-12-06-00-03-02";
    const shutId = "2026-12-06-00-08-02";
    await writeFile(path.join(root, "pix", `${openId}.jpg`), "a");
    const shut = path.join(root, "pix", `${shutId}.jpg`);
    await writeFile(shut, "b");
    await chmod(shut, 0);
    expect(await readablePictureIds(root, [openId, shutId, "2026-12-06-00-13-02"])).toEqual([openId]);
  });

  it("lists dated videos newest first and ignores names it cannot parse", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "weatherdash-"));
    await mkdir(path.join(root, "vid/2025"), { recursive: true });
    await mkdir(path.join(root, "vid/2026"), { recursive: true });
    await writeFile(path.join(root, "vid/2025/2025-12-31.mp4"), "a");
    await writeFile(path.join(root, "vid/2026/2026-01-01.mp4"), "b");
    await writeFile(path.join(root, "vid/2026/notes.mp4"), "c");
    await writeFile(path.join(root, "vid/2026-01-02.mp4"), "e");
    await writeFile(path.join(root, "pix-not-here"), "d");
    expect(videoFile(root, "2026-01-02")).toBe(path.resolve(root, "vid/2026-01-02.mp4"));
    expect(await videoDates(root)).toEqual(["2025-12-31", "2026-01-01", "2026-01-02"]);
    expect(await recentVideoStamps(root)).toEqual(["2026-01-02", "2026-01-01", "2025-12-31"]);
  });
});
