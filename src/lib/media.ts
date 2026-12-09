import { constants, existsSync } from "node:fs";
import { access, readdir, stat } from "node:fs/promises";
import path from "node:path";

const STAMP = /^(\d{4})-(\d{2})-(\d{2})$/;
const VIDEO_NAME = /^(\d{4})-(\d{2})-(\d{2})\.mp4$/;
const PICTURE_ID = /^(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})-(\d{2})$/;
const PICTURE_NAME = /^(\d{4})-(\d{2})-(\d{2})-(\d{2})-(\d{2})-(\d{2})\.jpg$/;

const nameCache = new Map<string, { mtimeMs: number; names: string[] }>();

export function mediaRoot(): string {
  const configured = [process.env.MEDIA_ROOT, process.env.MEDIA_HOST_PATH].filter((value): value is string => Boolean(value));
  const found = configured.find((root) => existsSync(root));
  if (found) return found;
  if (configured.length === 0) throw new Error("MEDIA_ROOT is not set");
  throw new Error(`media directory not found: ${configured.join(", ")}`);
}

export function contained(root: string, file: string): string {
  const base = path.resolve(root);
  const resolved = path.resolve(file);
  if (resolved !== base && !resolved.startsWith(`${base}${path.sep}`)) {
    throw new Error("path escapes the media root");
  }
  return resolved;
}

export function currentImageFile(root: string): string {
  return contained(root, path.join(root, "pix", "current.jpg"));
}

export function videoFile(root: string, stamp: string): string {
  if (!STAMP.test(stamp)) throw new Error("video date must be YYYY-MM-DD");
  const nested = contained(root, path.join(root, "vid", stamp.slice(0, 4), `${stamp}.mp4`));
  if (existsSync(nested)) return nested;
  const loose = contained(root, path.join(root, "vid", `${stamp}.mp4`));
  if (existsSync(loose)) return loose;
  return nested;
}

export function pictureFile(root: string, id: string): string {
  const match = PICTURE_ID.exec(id);
  if (!match) throw new Error("picture id must be YYYY-MM-DD-HH-MM-SS");
  const year = match[1];
  const month = match[2];
  const name = `${id}.jpg`;
  const candidates = [path.join(root, "pix", year, month, name), path.join(root, "pix", year, name), path.join(root, "pix", name)];
  for (const candidate of candidates) {
    const file = contained(root, candidate);
    if (existsSync(file)) return file;
  }
  throw new Error("picture not found");
}

export function pictureClock(id: string): string {
  const match = PICTURE_ID.exec(id);
  if (!match) return id;
  const hour = Number(match[4]);
  const minute = match[5];
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minute} ${suffix}`;
}

export async function readablePictureIds(root: string, ids: string[]): Promise<string[]> {
  const kept: string[] = [];
  for (const id of ids) {
    try {
      await access(pictureFile(root, id), constants.R_OK);
      kept.push(id);
    } catch {
      // The file is missing or the station user cannot open it.
    }
  }
  return kept;
}

export async function picturesOnDate(root: string, date: string): Promise<string[]> {
  if (!STAMP.test(date)) throw new Error("picture date must be YYYY-MM-DD");
  const [year, month] = date.split("-");
  const ids = new Set(pictureIds(await namesIn(contained(root, path.join(root, "pix"))), date));
  const earliest = [...ids].sort()[0]?.slice(11, 19);
  // A loose day that already has a frame at dawn is complete. Older days live in the year folder,
  // and a partial copy is missing those first frames, so look there when dawn is absent.
  if (earliest == null || earliest > "00-15-00") {
    for (const dir of [path.join(root, "pix", year), path.join(root, "pix", year, month)]) {
      for (const id of pictureIds(await namesIn(contained(root, dir)), date)) ids.add(id);
    }
  }
  return [...ids].sort();
}

export async function loosePictureDates(root: string): Promise<string[]> {
  const names = await namesIn(contained(root, path.join(root, "pix")));
  const dates = new Set<string>();
  for (const name of names) {
    const match = PICTURE_NAME.exec(name);
    if (match) dates.add(`${match[1]}-${match[2]}-${match[3]}`);
  }
  return [...dates].sort();
}

export async function archivedPictureDates(root: string, year: string, month: string): Promise<string[]> {
  if (!/^\d{4}$/.test(year) || !/^\d{2}$/.test(month)) return [];
  const prefix = `${year}-${month}-`;
  const dirs = [path.join(root, "pix", year), path.join(root, "pix", year, month)];
  const dates = new Set<string>();
  for (const dir of dirs) {
    for (const name of await namesIn(contained(root, dir))) {
      if (!name.startsWith(prefix) || !PICTURE_NAME.test(name)) continue;
      dates.add(name.slice(0, 10));
    }
  }
  return [...dates].sort();
}

export function parseByteRange(header: string, size: number): { start: number; end: number } | "invalid" {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || size <= 0) return "invalid";
  let start: number;
  let end: number;
  if (!match[1] && match[2]) {
    const suffix = Number(match[2]);
    if (!Number.isFinite(suffix) || suffix <= 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = match[1] ? Number(match[1]) : 0;
    end = match[2] ? Number(match[2]) : size - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || end < start) return "invalid";
  return { start, end: Math.min(end, size - 1) };
}

export async function videoDates(root: string): Promise<string[]> {
  const vidRoot = contained(root, path.join(root, "vid"));
  let entries: { name: string; isDirectory: () => boolean; isFile: () => boolean }[] = [];
  try {
    entries = await readdir(vidRoot, { withFileTypes: true });
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
  const stamps = new Set<string>();
  for (const entry of entries) {
    if (entry.isDirectory() && /^\d{4}$/.test(entry.name)) {
      for (const name of await namesIn(contained(root, path.join(vidRoot, entry.name)))) addVideoStamp(stamps, name, entry.name);
      continue;
    }
    if (entry.isFile()) addVideoStamp(stamps, entry.name);
  }
  return [...stamps].sort();
}

function addVideoStamp(stamps: Set<string>, name: string, year?: string): void {
  const match = VIDEO_NAME.exec(name);
  if (!match || (year != null && match[1] !== year)) return;
  stamps.add(`${match[1]}-${match[2]}-${match[3]}`);
}

export async function recentVideoStamps(root: string, limit = 8): Promise<string[]> {
  const stamps = await videoDates(root);
  return stamps.slice(-Math.max(limit, 0)).reverse();
}

function pictureIds(names: string[], date: string): string[] {
  const prefix = `${date}-`;
  const ids: string[] = [];
  for (const name of names) {
    if (!name.startsWith(prefix) || !PICTURE_NAME.test(name)) continue;
    ids.push(name.slice(0, -4));
  }
  return ids;
}

async function namesIn(dir: string): Promise<string[]> {
  let mtimeMs = 0;
  try {
    mtimeMs = (await stat(dir)).mtimeMs;
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
  const hit = nameCache.get(dir);
  if (hit && hit.mtimeMs === mtimeMs) return hit.names;
  const names = await readdir(dir);
  nameCache.set(dir, { mtimeMs, names });
  return names;
}

function isMissing(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}
