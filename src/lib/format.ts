export function num(value: string | number | null | undefined): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function round(value: number, digits = 1): string {
  return value.toFixed(digits);
}

export function msToMph(metersPerSecond: number): number {
  return metersPerSecond * 2.2369362920544;
}

export function mmToInches(millimeters: number): number {
  return millimeters / 25.4;
}

export function hpaToInHg(hectopascals: number): number {
  return hectopascals * 0.029529983071445;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDuration(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds)) return "none";
  const whole = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function compassLabel(degrees: number): string {
  const labels = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const index = Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16;
  return labels[index] ?? "N";
}

export function pm25Category(value: number): string {
  if (value <= 12) return "Good";
  if (value <= 35.4) return "Moderate";
  if (value <= 55.4) return "Unhealthy for sensitive groups";
  if (value <= 150.4) return "Unhealthy";
  if (value <= 250.4) return "Very unhealthy";
  return "Hazardous";
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Unknown error";
}

export async function settle<T>(work: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; message: string }> {
  try {
    return { ok: true, value: await work() };
  } catch (error) {
    return { ok: false, message: errorMessage(error) };
  }
}

export function bitFlag(value: unknown): boolean {
  if (typeof Buffer !== "undefined" && Buffer.isBuffer(value)) return value.length > 0 && value[0] !== 0;
  return value === true || value === 1 || value === "1";
}
