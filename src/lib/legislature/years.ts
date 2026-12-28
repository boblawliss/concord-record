/**
 * Session years. The record holds more than one, and a refresh can add another,
 * so nothing here names a year. A blank year means the newest one on the record.
 */

/** A year in a bills address: "all", four digits, or blank. Anything else is blank. */
export function asYear(value: unknown): string {
  if (value === "all") return "all";
  const text = typeof value === "number" && Number.isFinite(value) ? String(value) : typeof value === "string" ? value.trim() : "";
  return /^\d{4}$/.test(text) ? text : "";
}

export function latestYear(years: Iterable<number>): number {
  let latest = 0;
  for (const year of years) if (year > latest) latest = year;
  return latest;
}

/** Whether a bill belongs in the chosen year. Blank is the newest year. */
export function matchesYear(selected: string, billYear: number, latest: number): boolean {
  if (selected === "all") return true;
  return billYear === (selected ? Number(selected) : latest);
}

export type YearOption = { year: string; label: string };

/** Newest first. A year whose bills have no titles is said to be docket only. */
export function yearOptions(bills: Iterable<{ year: number; titled: boolean }>): YearOption[] {
  const counts = new Map<number, number>();
  for (const bill of bills) counts.set(bill.year, (counts.get(bill.year) ?? 0) + (bill.titled ? 1 : 0));
  return [...counts.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, titled]) => ({ year: String(year), label: `${year}, ${titled > 0 ? "with titles" : "docket only"}` }));
}
