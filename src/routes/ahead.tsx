import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import * as Popover from "@radix-ui/react-popover";
import { BillNumber, Field, MailLink, Offsite, PageIntro, SideMark, controlClass, pageLinkClass } from "@/components/shell";
import { aheadSearch, loadAhead } from "@/lib/legislature/api";
import { addDays, formatDay } from "@/lib/legislature/format";

/** URL state. A blank filter is left out of the address. */
type AheadParams = {
  from?: string;
  to?: string;
  chamber?: "H" | "S";
  member?: string;
};

export const Route = createFileRoute("/ahead")({
  validateSearch: (search: Record<string, unknown>): AheadParams => {
    const clean = aheadSearch(search);
    return {
      from: clean.from || undefined,
      to: clean.to || undefined,
      chamber: clean.chamber || undefined,
      member: clean.member || undefined,
    };
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadAhead({ data: deps }),
  head: () => ({ meta: [{ title: "Week ahead · Concord Record" }] }),
  component: AheadPage,
});

type Data = Awaited<ReturnType<typeof loadAhead>>;
type Row = Data["rows"][number];
type SortKey = "chamber" | "bill" | "summary" | "when" | "room" | "sponsor";
type SortRule = { key: SortKey; dir: 1 | -1 };

const COLUMNS: { key: SortKey; label: string; className?: string }[] = [
  { key: "chamber", label: "Chamber" },
  { key: "bill", label: "Bill" },
  { key: "summary", label: "Summary", className: "min-w-64" },
  { key: "when", label: "Date and time" },
  { key: "room", label: "Room" },
  { key: "sponsor", label: "Prime sponsor" },
];

/** Branch, then date and time, then bill number. */
const DEFAULT_SORT: SortRule[] = [
  { key: "chamber", dir: 1 },
  { key: "when", dir: 1 },
  { key: "bill", dir: 1 },
];

function billOrder(number: string): [string, number] {
  const match = /^([A-Za-z]+)\s*(\d+)/.exec(number.trim());
  return match ? [match[1].toUpperCase(), Number(match[2])] : [number, 0];
}

function compare(a: Row, b: Row, key: SortKey): number {
  switch (key) {
    case "chamber":
      return a.chamber.localeCompare(b.chamber);
    case "bill": {
      const [pa, na] = billOrder(a.number);
      const [pb, nb] = billOrder(b.number);
      return pa.localeCompare(pb) || na - nb;
    }
    case "summary":
      return a.title.localeCompare(b.title, "en", { sensitivity: "base" });
    case "when":
      return a.at.localeCompare(b.at);
    case "room":
      return a.place.localeCompare(b.place, "en", { numeric: true });
    case "sponsor":
      return a.prime.localeCompare(b.prime, "en", { sensitivity: "base" });
  }
}

const SORT_WORDS: Record<SortKey, { name: string; up: string; down: string }> = {
  chamber: { name: "chamber", up: "House first", down: "Senate first" },
  bill: { name: "bill number", up: "low to high", down: "high to low" },
  summary: { name: "summary", up: "A to Z", down: "Z to A" },
  when: { name: "date and time", up: "soonest first", down: "latest first" },
  room: { name: "room", up: "A to Z", down: "Z to A" },
  sponsor: { name: "prime sponsor", up: "A to Z", down: "Z to A" },
};

/** "Prime sponsor (Z to A), then bill number (low to high), then chamber, date and time." */
function describeSort(rules: SortRule[]): string {
  const chosen = rules.map((rule) => {
    const words = SORT_WORDS[rule.key];
    return `${words.name} (${rule.dir === 1 ? words.up : words.down})`;
  });
  const rest = DEFAULT_SORT.filter((rule) => !rules.some((picked) => picked.key === rule.key)).map((rule) => SORT_WORDS[rule.key].name);
  const tail = rest.length ? `${rest.slice(0, -1).join(", ")}${rest.length > 1 ? " and " : ""}${rest.at(-1)}` : "";
  const parts = tail ? [...chosen, tail] : chosen;
  const sentence = parts.join(", then ");
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

function sortRows(rows: Row[], rules: SortRule[]): Row[] {
  const order = [...rules, ...DEFAULT_SORT];
  return rows.slice().sort((a, b) => {
    for (const rule of order) {
      const result = compare(a, b, rule.key) * rule.dir;
      if (result) return result;
    }
    return 0;
  });
}

function AheadPage() {
  const search = Route.useSearch();
  const data = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const [sorts, setSorts] = useState<SortRule[]>([]);
  const rows = useMemo(() => sortRows(data.rows, sorts), [data.rows, sorts]);

  const go = (next: AheadParams) => {
    void navigate({ search: { ...search, ...next } });
  };

  const sortBy = (key: SortKey) => {
    setSorts((current) => {
      const top = current[0];
      if (top?.key === key) return [{ key, dir: top.dir === 1 ? -1 : 1 }, ...current.slice(1)];
      return [{ key, dir: 1 }, ...current.filter((rule) => rule.key !== key)];
    });
  };

  const memberLabel = (person: Data["members"][number]) =>
    `${person.name} (${person.chamber}${person.party ? `, ${person.party}` : ""}${person.former ? ", former" : ""})`;
  const memberByLabel = useMemo(() => new Map(data.members.map((person) => [memberLabel(person), person.id])), [data.members]);
  const chosen = data.member ? data.members.find((person) => person.id === data.member?.id) : undefined;

  const empty = rows.length === 0;
  const pastRecord = data.newest !== "" && data.from > data.newest;

  return (
    <div>
      <PageIntro
        kicker="Week ahead"
        title="Seven days out, in one table."
        lede="Every bill hearing, executive session, and work session in the House and Senate for the next seven days. Committees meet on short notice. This is the notice."
      />

      <div className="grid grid-cols-1 gap-3 rounded-3xl border border-line bg-raised p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Chamber">
          <select
            className={controlClass}
            value={search.chamber ?? ""}
            onChange={(event) => go({ chamber: event.target.value === "H" || event.target.value === "S" ? event.target.value : undefined })}
          >
            <option value="">House and Senate</option>
            <option value="H">House</option>
            <option value="S">Senate</option>
          </select>
        </Field>
        <Field label="From">
          <input
            type="date"
            className={controlClass}
            value={data.from}
            onChange={(event) => {
              const from = event.target.value;
              if (!from) return;
              go({ from, to: data.to < from ? from : data.to });
            }}
          />
        </Field>
        <Field label="To">
          <input
            type="date"
            className={controlClass}
            value={data.to}
            min={data.from}
            onChange={(event) => {
              const to = event.target.value;
              if (!to) return;
              go({ from: data.from, to });
            }}
          />
        </Field>
        <div className="flex items-end gap-2">
          <button
            type="button"
            className={`${pageLinkClass} flex-1 justify-center`}
            aria-pressed={data.from === data.today && data.to === data.today}
            onClick={() => go({ from: data.today, to: data.today })}
          >
            Today
          </button>
          <button type="button" className={`${pageLinkClass} flex-1 justify-center`} aria-pressed={data.rolling} onClick={() => go({ from: undefined, to: undefined })}>
            Next 7 days
          </button>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <Field label="Sponsored by">
            <div className="flex gap-2">
              <input
                key={data.member?.id ?? "anyone"}
                list="ahead-members"
                className={controlClass}
                placeholder="Start typing a legislator's name"
                defaultValue={chosen ? memberLabel(chosen) : ""}
                onChange={(event) => {
                  const id = memberByLabel.get(event.target.value);
                  if (id) go({ member: id });
                }}
              />
              {data.member ? (
                <button type="button" className={pageLinkClass} onClick={() => go({ member: undefined })}>
                  Clear
                </button>
              ) : null}
            </div>
          </Field>
          <datalist id="ahead-members">
            {data.members.map((person) => (
              <option key={person.id} value={memberLabel(person)} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div>
          <p className="text-muted">
            {rows.length.toLocaleString()} {rows.length === 1 ? "meeting" : "meetings"} · {data.span}
            {data.rolling ? " (the next 7 days)" : " (a range you chose. Next 7 days goes back.)"}
            {data.member ? ` · bills ${data.member.name} sponsored` : ""}
          </p>
          <p className="mt-1 text-ink" aria-live="polite">
            <span className="font-medium">{sorts.length ? "Sorted by " : "Default order: "}</span>
            {sorts.length ? describeSort(sorts).replace(/^./, (letter) => letter.toLowerCase()) : describeSort([])}
            {sorts.length ? null : <span className="text-muted"> Click a heading to sort by it. Click another to sort within that.</span>}
          </p>
        </div>
        {sorts.length ? (
          <div className="flex flex-nowrap items-center gap-2">
            <button type="button" className={pageLinkClass} onClick={() => setSorts((current) => current.slice(1))}>
              Undo last sort
            </button>
            <button type="button" className={pageLinkClass} onClick={() => setSorts([])}>
              Default sort
            </button>
          </div>
        ) : null}
      </div>

      {empty ? (
        <div className="mt-4 max-w-3xl text-muted">
          <p>
            Nothing is on the calendar for {data.span}.
            {pastRecord ? ` The record's newest hearing is ${data.newestLabel}. A refresh of the data would show anything scheduled since.` : ""}
          </p>
          {pastRecord ? (
            <p className="mt-3">
              <Link to="/ahead" search={{ ...search, from: addDays(data.newest, -6), to: data.newest }} className="font-medium text-accent">
                Show the last week in the record ({formatDay(addDays(data.newest, -6))} to {data.newestLabel})
              </Link>
            </p>
          ) : null}
        </div>
      ) : (
        // `relative` keeps the sr-only text inside the table's scroll box, so the page itself never scrolls sideways.
        <div className="relative mt-4 overflow-x-auto rounded-3xl border border-line bg-raised">
          <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
            <thead className="border-b border-line">
              <tr>
                {COLUMNS.map((column) => {
                  const position = sorts.findIndex((rule) => rule.key === column.key);
                  const rule = position >= 0 ? sorts[position] : undefined;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      className={`px-3 py-2 font-medium ${column.className ?? ""}`}
                      aria-sort={position === 0 && rule ? (rule.dir === 1 ? "ascending" : "descending") : "none"}
                    >
                      <button type="button" className="inline-flex items-center gap-1 rounded py-1 text-ink hover:text-accent" onClick={() => sortBy(column.key)}>
                        {column.label}
                        {rule ? (
                          <span className="inline-flex items-center gap-0.5 text-accent">
                            <span aria-hidden="true">{rule.dir === 1 ? "▲" : "▼"}</span>
                            {sorts.length > 1 ? (
                              <span className="rounded-full bg-accent px-1.5 text-xs leading-4 text-accent-fg">
                                <span className="sr-only">sort </span>
                                {position + 1}
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span aria-hidden="true" className="text-faint">
                            ↕
                          </span>
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((row) => (
                <tr key={row.key} className="align-top hover:bg-paper">
                  <td className="px-3 py-3 whitespace-nowrap">{row.chamber}</td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <Link to="/bill/$billId" params={{ billId: row.billId }} className="font-medium tracking-wide text-accent">
                      <BillNumber number={row.number} label={false} />
                    </Link>
                  </td>
                  <td className="px-3 py-3">
                    <Link to="/bill/$billId" params={{ billId: row.billId }} className="text-ink hover:text-accent">
                      {row.title}
                    </Link>
                    <div className="mt-1">
                      <Offsite href={row.officialUrl} className="text-xs font-medium text-accent">
                        Official status and text
                      </Offsite>
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span className="block">{row.day}</span>
                    <span className="block text-muted">
                      {[row.time, row.kind].filter(Boolean).join(" · ")}
                    </span>
                  </td>
                  <td className="px-3 py-3">{row.place || <span className="text-faint">Not listed</span>}</td>
                  <td className="px-3 py-3">
                    <Sponsors row={row} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const SIDE_LABEL: Record<string, string> = {
  R: "Republican sponsors",
  D: "Democratic sponsors",
  both: "Sponsors from both parties",
};

function Sponsors({ row }: { row: Row }) {
  const sideLabel = SIDE_LABEL[row.side] ?? "Party not listed";
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="group inline-flex items-start gap-2 rounded text-left">
          <span className="mt-0.5 shrink-0">
            <SideMark side={row.side} />
          </span>
          <span className="underline decoration-line decoration-dotted underline-offset-4 group-hover:text-accent group-hover:decoration-accent">
            {row.prime || "Not listed"}
            <span className="sr-only">. Show all sponsors of {row.number}.</span>
          </span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-30 flex max-h-[min(24rem,var(--radix-popover-content-available-height))] w-80 max-w-[calc(100vw-1.5rem)] flex-col rounded-2xl border border-line bg-raised p-4 text-sm shadow-lg"
        >
          <p className="shrink-0 font-medium">
            {row.number} sponsors <span className="font-normal text-muted">· {sideLabel}</span>
          </p>
          <ul className="mt-3 min-h-0 flex-1 space-y-3 overflow-y-auto">
            {row.sponsors.map((sponsor) => (
              <li key={sponsor.id}>
                <p className="flex items-center gap-2">
                  {sponsor.linked ? (
                    <Link
                      to="/member/$personId"
                      params={{ personId: sponsor.id }}
                      className={sponsor.prime ? "font-bold italic text-ink hover:text-accent" : "text-ink hover:text-accent"}
                    >
                      {sponsor.name}
                    </Link>
                  ) : (
                    <span className={sponsor.prime ? "font-bold italic text-muted" : "text-muted"}>{sponsor.name}</span>
                  )}
                  <SideMark side={sponsor.party} />
                  {sponsor.prime ? <span className="text-xs text-muted">Prime sponsor</span> : null}
                </p>
                {sponsor.email ? <MailLink email={sponsor.email} className="mt-0.5 text-xs text-accent" /> : null}
              </li>
            ))}
          </ul>
          <p className="mt-3 shrink-0 text-xs text-muted">The public record has email addresses, not phone numbers.</p>
          <Popover.Arrow className="fill-raised" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
