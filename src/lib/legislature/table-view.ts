/** Helpers for the Bills Table-View: one row per bill, three columns. */

export const TITLE_CHARS = 75;

/** The first 75 characters of a title, cut at 75 with an ellipsis when there is more. */
export function shortTitle(title: string, max = TITLE_CHARS): string {
  const text = title.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}

/** Who sponsored it, in words. `side` is R, D, both, I, or blank. */
export function sponsorText(side: string): string {
  if (side === "R") return "Republicans only";
  if (side === "D") return "Democrats only";
  if (side === "both") return "Both parties";
  if (side === "I") return "Independents only";
  return "Party not listed";
}

export type TableSortKey = "bill" | "hearing" | "sponsors";
export type TableSortRule = { key: TableSortKey; dir: 1 | -1 };

export const TABLE_DEFAULT_SORT: TableSortRule[] = [{ key: "bill", dir: 1 }];

export type TableSortable = { number: string; nextAt: string; side: string };

/** "HB 112" sorts as HB, then 112, so HB 9 comes before HB 112. */
export function billOrder(number: string): [string, number] {
  const match = /^([A-Za-z]+)\s*(\d+)/.exec(number.trim());
  return match ? [match[1].toUpperCase(), Number(match[2])] : [number, 0];
}

/**
 * Compare two rows on one key, ascending. A bill with no hearing returns 0 on
 * the hearing key against another with none, and `hasNoHearing` lets the
 * caller keep those last whichever way the sort runs.
 */
export function compareRows(a: TableSortable, b: TableSortable, key: TableSortKey): number {
  switch (key) {
    case "bill": {
      const [pa, na] = billOrder(a.number);
      const [pb, nb] = billOrder(b.number);
      return pa.localeCompare(pb) || na - nb;
    }
    case "hearing":
      return a.nextAt.localeCompare(b.nextAt);
    case "sponsors":
      return sponsorText(a.side).localeCompare(sponsorText(b.side));
  }
}

/** Sort a copy of the rows. Earlier rules win. A bill with no hearing stays last on the hearing key. */
export function sortTable<T extends TableSortable>(rows: T[], rules: TableSortRule[]): T[] {
  const order = [...rules, ...TABLE_DEFAULT_SORT.filter((rule) => !rules.some((picked) => picked.key === rule.key))];
  return rows.slice().sort((a, b) => {
    for (const rule of order) {
      if (rule.key === "hearing" && (!a.nextAt || !b.nextAt)) {
        if (!a.nextAt && !b.nextAt) continue;
        return a.nextAt ? -1 : 1;
      }
      const result = compareRows(a, b, rule.key) * rule.dir;
      if (result) return result;
    }
    return 0;
  });
}

const WORDS: Record<TableSortKey, { name: string; up: string; down: string }> = {
  bill: { name: "bill number", up: "low to high", down: "high to low" },
  hearing: { name: "next hearing", up: "soonest first", down: "latest first" },
  sponsors: { name: "who sponsored it", up: "A to Z", down: "Z to A" },
};

/** "Next hearing (soonest first), then bill number (low to high)." */
export function describeTableSort(rules: TableSortRule[]): string {
  const order = [...rules, ...TABLE_DEFAULT_SORT.filter((rule) => !rules.some((picked) => picked.key === rule.key))];
  const parts = order.map((rule) => `${WORDS[rule.key].name} (${rule.dir === 1 ? WORDS[rule.key].up : WORDS[rule.key].down})`);
  const sentence = parts.join(", then ");
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

/** Click a heading: the first click sorts by it, a second click flips it, a click on another stacks. */
export function clickSort(current: TableSortRule[], key: TableSortKey): TableSortRule[] {
  const top = current[0];
  if (top?.key === key) return [{ key, dir: top.dir === 1 ? -1 : 1 }, ...current.slice(1)];
  return [{ key, dir: 1 }, ...current.filter((rule) => rule.key !== key)];
}
