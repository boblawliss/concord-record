import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import * as Popover from "@radix-ui/react-popover";
import { BillNumber, Field, PageIntro, SearchMark, SideMark, buttonClass, controlClass, pageLinkClass } from "@/components/shell";
import { loadBillsTable, tableSearch } from "@/lib/legislature/api";
import { clickSort, describeTableSort, shortTitle, sortTable, sponsorText, type TableSortKey, type TableSortRule } from "@/lib/legislature/table-view";

type TableParams = { q?: string; chamber?: "H" | "S"; year?: string; moving?: "all" };

export const Route = createFileRoute("/bills_/table")({
  validateSearch: (search: Record<string, unknown>): TableParams => {
    const clean = tableSearch(search);
    return {
      q: clean.q || undefined,
      chamber: clean.chamber || undefined,
      year: clean.year || undefined,
      moving: clean.moving === "all" ? "all" : undefined,
    };
  },
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadBillsTable({ data: deps }),
  head: () => ({ meta: [{ title: "Bills, Table-View · Concord Record" }] }),
  component: TablePage,
});

const COLUMNS: { key: TableSortKey; label: string; className?: string }[] = [
  { key: "bill", label: "Bill", className: "min-w-72" },
  { key: "hearing", label: "Next hearing" },
  { key: "sponsors", label: "Sponsored by" },
];

type TableRow = Awaited<ReturnType<typeof loadBillsTable>>["rows"][number];

/** The colored box. Hover, focus, or tap it to list every sponsor, prime sponsor first. */
function SponsorList({ row }: { row: TableRow }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          className="rounded"
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          aria-label={`${sponsorText(row.side)}. Show the sponsors of ${row.number}.`}
        >
          <SideMark side={row.side} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          className="z-30 flex max-h-[min(24rem,var(--radix-popover-content-available-height))] w-72 max-w-[calc(100vw-1.5rem)] flex-col rounded-2xl border border-line bg-raised p-4 text-sm shadow-lg"
        >
          <p className="shrink-0 font-medium">{row.number} sponsors</p>
          <ul className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto">
            {row.sponsors.map((sponsor) => (
              <li key={sponsor.id} className="flex items-center gap-2">
                <span aria-hidden="true" className={`w-3 shrink-0 text-center ${sponsor.prime ? "text-ink" : "invisible"}`}>
                  ●
                </span>
                <span className={sponsor.prime ? "font-bold text-ink" : "text-ink"}>{sponsor.name}</span>
                <SideMark side={sponsor.party} />
                {sponsor.prime ? <span className="text-xs text-muted">Prime sponsor</span> : null}
              </li>
            ))}
          </ul>
          <Popover.Arrow className="fill-raised" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function TablePage() {
  const search = Route.useSearch();
  const data = Route.useLoaderData();
  const navigate = Route.useNavigate();
  const [sorts, setSorts] = useState<TableSortRule[]>([]);
  const rows = useMemo(() => sortTable(data.rows, sorts), [data.rows, sorts]);

  const go = (next: TableParams) => {
    void navigate({ search: { ...search, ...next } });
  };

  return (
    <div>
      <PageIntro
        kicker="Bills · Table-View"
        title="Every bill on one line."
        lede="One row per bill: the number and the start of its title, the next hearing if the record has one, and which party sponsored it. Click a heading to sort."
      />

      <form
        key={`${search.q ?? ""}|${data.year}`}
        className="grid grid-cols-1 gap-3 rounded-3xl border border-line bg-raised p-4 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
          go({ q: q || undefined });
        }}
      >
        <div className="sm:col-span-2 lg:col-span-4">
          <Field label="Search">
            <div className="flex gap-2">
              <input name="q" defaultValue={search.q ?? ""} placeholder="School funding, a bill number, a name" className={controlClass} />
              <button type="submit" className={buttonClass}>
                <SearchMark />
                Search
              </button>
            </div>
          </Field>
        </div>
        <Field label="Chamber of origin">
          <select className={controlClass} value={search.chamber ?? ""} onChange={(event) => go({ chamber: event.target.value === "H" || event.target.value === "S" ? event.target.value : undefined })}>
            <option value="">Either</option>
            <option value="H">House</option>
            <option value="S">Senate</option>
          </select>
        </Field>
        <Field label="Session year">
          <select className={controlClass} value={search.year ?? data.year} onChange={(event) => go({ year: event.target.value })}>
            {data.facets.years.map((choice) => (
              <option key={choice.year} value={choice.year}>
                {choice.label}
              </option>
            ))}
            <option value="all">All years</option>
          </select>
        </Field>
        <Field label="Which bills">
          <select className={controlClass} value={search.moving ?? "moving"} onChange={(event) => go({ moving: event.target.value === "all" ? "all" : undefined })}>
            <option value="moving">Still moving</option>
            <option value="all">Everything on the record</option>
          </select>
        </Field>
        <div className="flex items-end">
          <Link to="/bills" search={{ q: search.q ?? "", topic: "", chamber: search.chamber ?? "", status: "", year: search.year ?? "", committee: "", moving: search.moving ?? "moving", sort: "recent", page: 1 }} className={`${pageLinkClass} w-full justify-center`}>
            Back to the card list
          </Link>
        </div>
      </form>

      <div className="mt-6 flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div>
          <p className="text-muted">
            {data.total.toLocaleString()} {data.total === 1 ? "bill" : "bills"} · {data.withHearing.toLocaleString()} with a hearing on the calendar
          </p>
          <p className="mt-1 text-ink" aria-live="polite">
            <span className="font-medium">{sorts.length ? "Sorted by " : "Default order: "}</span>
            {describeTableSort(sorts).replace(/^./, (letter) => (sorts.length ? letter.toLowerCase() : letter))}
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

      {rows.length === 0 ? (
        <p className="mt-4 max-w-3xl text-muted">Nothing matched. Try a broader search, or set “Which bills” to everything on the record.</p>
      ) : (
        // `relative` keeps the sr-only text inside the table's scroll box, so the page itself never scrolls sideways.
        <div className="relative mt-4 overflow-x-auto rounded-3xl border border-line bg-raised">
          <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
            <thead className="border-b border-line">
              <tr>
                {COLUMNS.map((column) => {
                  const position = sorts.findIndex((rule) => rule.key === column.key);
                  const rule = position >= 0 ? sorts[position] : undefined;
                  return (
                    <th key={column.key} scope="col" className={`px-3 py-2 font-medium ${column.className ?? ""}`} aria-sort={position === 0 && rule ? (rule.dir === 1 ? "ascending" : "descending") : "none"}>
                      <button type="button" className="inline-flex items-center gap-1 rounded py-1 text-ink hover:text-accent" onClick={() => setSorts((current) => clickSort(current, column.key))}>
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
                <tr key={row.id} className="align-top hover:bg-paper">
                  <td className="px-3 py-3">
                    <Link to="/bill/$billId" params={{ billId: row.id }} className="flex items-baseline gap-2 hover:text-accent">
                      <span className="shrink-0 font-medium tracking-wide text-accent">
                        <BillNumber number={row.number} label={false} />
                      </span>
                      <span className="text-ink" title={row.title}>
                        {shortTitle(row.title)}
                      </span>
                    </Link>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {row.nextAt ? (
                      <>
                        <span className="block">
                          {row.nextDay}
                          {row.nextTime ? <span className="text-muted"> · {row.nextTime}</span> : null}
                        </span>
                        <span className="block text-muted">{row.nextPlace || "Location not listed"}</span>
                      </>
                    ) : (
                      <span className="text-faint">None scheduled yet</span>
                    )}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <SponsorList row={row} />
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
