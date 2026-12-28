import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { BillList } from "@/components/bill-row";
import { Field, PageIntro, PageWord, Pager, SearchMark, buttonClass, controlClass, pageLinkClass, pageNextClass } from "@/components/shell";
import { loadBills } from "@/lib/legislature/api";
import type { BillSearch } from "@/lib/legislature/types";
import { asQuery, searchAction } from "@/lib/legislature/query";
import { asYear } from "@/lib/legislature/years";

const pageLink = pageLinkClass;
const pageNext = pageNextClass;

export const Route = createFileRoute("/bills")({
  validateSearch: (search: Record<string, unknown>): BillSearch => ({
    q: asQuery(search.q, 200),
    topic: typeof search.topic === "string" ? search.topic : "",
    chamber: search.chamber === "H" || search.chamber === "S" ? search.chamber : "",
    status: typeof search.status === "string" ? search.status : "",
    year: asYear(search.year),
    committee: typeof search.committee === "string" ? search.committee : "",
    moving: search.moving === "all" ? "all" : "moving",
    sort: search.sort === "number" ? "number" : "recent",
    page: Math.max(1, Math.floor(Number(search.page)) || 1),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadBills({ data: deps }),
  head: () => ({ meta: [{ title: "Bills · Concord Record" }] }),
  component: BillsPage,
});

function BillsPage() {
  const search = Route.useSearch();
  const data = Route.useLoaderData();

  return (
    <div>
      <PageIntro
        kicker="Bills"
        title="One page for the bill, not six."
        lede="The list opens on bills that are still moving. Each row is one sentence about where that bill stands. A switch shows laws and bills that already died."
      />
      <BillFilters key={JSON.stringify({ ...search, page: 1 })} search={search} year={data.year} facets={data.facets} />

      <div className="mt-6">
        <BillsPager search={search} page={data.page} pages={data.pages} total={data.total} showSort />
      </div>

      {data.items.length === 0 ? (
        <p className="mt-8 text-muted">
          {search.moving === "moving"
            ? "Nothing matched among bills still moving. Switch “Which bills” to everything on the record, or try a broader topic."
            : "Nothing matched. Try a broader topic, or switch the session year to all years."}
        </p>
      ) : (
        <div className="mt-4">
          <BillList bills={data.items} />
        </div>
      )}

      <div className="mt-6">
        <BillsPager search={search} page={data.page} pages={data.pages} total={data.total} />
      </div>
    </div>
  );
}

function BillFilters({
  search,
  year,
  facets,
}: {
  search: BillSearch;
  year: string;
  facets: {
    years: { year: string; label: string }[];
    topics: string[];
    statuses: { code: string; name: string }[];
    committees: { code: string; name: string; chamber: string }[];
  };
}) {
  const [chamber, setChamber] = useState(search.chamber);
  const [committee, setCommittee] = useState(() => keptCommittee(facets.committees, search.chamber, search.committee));
  const groups = chamber === "H" ? ["House"] : chamber === "S" ? ["Senate"] : ["House", "Senate"];

  function changeChamber(next: string) {
    setChamber(next);
    setCommittee((current) => keptCommittee(facets.committees, next, current));
  }

  return (
    <form action="/bills" method="get" className="grid grid-cols-1 gap-3 rounded-3xl border border-line bg-raised p-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(event) => { event.preventDefault(); window.location.assign(searchAction(event.currentTarget)); }}>
      <input type="hidden" name="sort" value={search.sort} />
      <div className="sm:col-span-2 lg:col-span-3">
        <Field label="Search">
          <input name="q" defaultValue={search.q} placeholder="School funding, a bill number, a name" className={controlClass} />
        </Field>
      </div>
      <Field label="Topic">
        <select name="topic" defaultValue={search.topic} className={controlClass}>
          <option value="">Any topic</option>
          {facets.topics.map((topic) => (
            <option key={topic} value={topic}>
              {topic}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Chamber of origin">
        <select name="chamber" value={chamber} onChange={(event) => changeChamber(event.target.value)} className={controlClass}>
          <option value="">Either</option>
          <option value="H">House</option>
          <option value="S">Senate</option>
        </select>
      </Field>
      <Field label="Where it stands">
        <select name="status" defaultValue={search.status} className={controlClass}>
          <option value="">Any status</option>
          {facets.statuses.map((status) => (
            <option key={status.code} value={status.code}>
              {status.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Which bills">
        <select name="moving" defaultValue={search.moving} className={controlClass}>
          <option value="moving">Still moving</option>
          <option value="all">Everything on the record</option>
        </select>
      </Field>
      <Field label="Session year">
        <select name="year" defaultValue={year} className={controlClass}>
          {facets.years.map((choice) => (
            <option key={choice.year} value={choice.year}>
              {choice.label}
            </option>
          ))}
          <option value="all">All years</option>
        </select>
      </Field>
      <Field label="Committee">
        <select name="committee" value={committee} onChange={(event) => setCommittee(event.target.value)} className={controlClass}>
          <option value="">Any committee</option>
          {groups.map((group) => {
            const items = facets.committees.filter((item) => item.chamber === group);
            if (!items.length) return null;
            return (
              <optgroup key={group} label={group}>
                {items.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </Field>
      <div className="flex items-end">
        <button type="submit" className={buttonClass}>
          <SearchMark />
          Search
        </button>
      </div>
    </form>
  );
}

function keptCommittee(committees: { code: string; chamber: string }[], chamber: string, committee: string): string {
  if (!committee) return "";
  const allowed = chamber === "H" ? "House" : chamber === "S" ? "Senate" : "";
  if (!allowed) return committee;
  return committees.some((item) => item.code === committee && item.chamber === allowed) ? committee : "";
}

function BillsPager({
  search,
  page,
  pages,
  total,
  showSort,
}: {
  search: BillSearch;
  page: number;
  pages: number;
  total: number;
  showSort?: boolean;
}) {
  return (
    <Pager
      page={page}
      pages={pages}
      total={total}
      unit="bills"
      aside={showSort ? <SortControl search={search} /> : undefined}
      previous={
        page > 1 ? (
          <Link to="/bills" search={{ ...search, page: page - 1 }} aria-label="Previous page" className={pageLink}>
            <PageWord direction="back">Previous</PageWord>
          </Link>
        ) : undefined
      }
      next={
        page < pages ? (
          <Link to="/bills" search={{ ...search, page: page + 1 }} aria-label="Next page" className={pageNext}>
            <PageWord direction="forward">Next</PageWord>
          </Link>
        ) : undefined
      }
    />
  );
}

function SortControl({ search }: { search: BillSearch }) {
  const navigate = useNavigate();
  return (
    <label className="flex items-center text-sm text-muted">
      <span className="sr-only">Sort</span>
      <select
        aria-label="Sort"
        className={`${controlClass} w-auto text-sm`}
        value={search.sort}
        onChange={(event) => {
          const sort = event.target.value === "number" ? "number" : "recent";
          void navigate({ to: "/bills", search: { ...search, sort, page: 1 } });
        }}
      >
        <option value="recent">Latest action</option>
        <option value="number">Bill number</option>
      </select>
    </label>
  );
}
