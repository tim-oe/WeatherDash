import Link from "next/link";

export function viewMode(value: string | string[] | undefined): "current" | "week" {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "week" ? "week" : "current";
}

export function SectionTabs({
  base,
  view,
  extra,
}: {
  base: string;
  view: "current" | "week";
  extra?: Record<string, string>;
}) {
  const current = new URLSearchParams(extra);
  const week = new URLSearchParams({ ...extra, view: "week" });
  const currentQuery = current.toString();
  return (
    <nav className="tabs" aria-label="Range">
      <Link href={currentQuery ? `${base}?${currentQuery}` : base} aria-current={view === "current" ? "page" : undefined} scroll={false}>
        Current
      </Link>
      <Link href={`${base}?${week.toString()}`} aria-current={view === "week" ? "page" : undefined} scroll={false}>
        Week
      </Link>
    </nav>
  );
}
