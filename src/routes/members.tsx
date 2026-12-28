import { createFileRoute, Link } from "@tanstack/react-router";
import { Offsite, Field, PageIntro, PageWord, Pager, SearchMark, SideMark, buttonClass, controlClass, pageLinkClass, pageNextClass } from "@/components/shell";
import { loadMembers } from "@/lib/legislature/api";
import { CITIZENS_TOWN } from "@/lib/legislature/civic";
import { asQuery, searchAction } from "@/lib/legislature/query";

const pageLink = pageLinkClass;
const pageNext = pageNextClass;

export const Route = createFileRoute("/members")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: asQuery(search.q, 120),
    chamber: search.chamber === "H" || search.chamber === "S" ? search.chamber : "",
    county: typeof search.county === "string" ? search.county : "",
    page: Math.max(1, Math.floor(Number(search.page)) || 1),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadMembers({ data: deps }),
  head: () => ({ meta: [{ title: "Legislators · Concord Record" }] }),
  component: MembersPage,
});

function MembersPage() {
  const search = Route.useSearch();
  const data = Route.useLoaderData();

  return (
    <div>
      <PageIntro
        kicker="Legislators"
        title="Who filed it."
        lede="The current House and Senate. Search a name to see the bills they sponsored. A member who has left still turns up in a search, marked Former, if they sponsored a bill on this record. A town often matches the State House, where their mail goes, not the town they represent."
      />
      <p className="mb-6 max-w-3xl text-sm text-muted">
        A town search here matches the mailing address, which is often the State House.{" "}
        <Offsite href={CITIZENS_TOWN} className="font-medium text-accent">
          Citizens Count lists who represents a town
        </Offsite>
        , including the cities that are split into wards. House district numbers start over in each county, so district 6 is a different seat in Belknap than in Cheshire. Choose the county, then search the number.
      </p>
      <form
        key={`${search.q}|${search.chamber}|${search.county}`}
        action="/members"
        method="get"
        className="grid grid-cols-1 gap-3 rounded-3xl border border-line bg-raised p-4 sm:grid-cols-2 lg:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          window.location.assign(searchAction(event.currentTarget));
        }}
      >
        <div className="sm:col-span-2 lg:col-span-3">
          <Field label="Search">
            <input name="q" defaultValue={search.q} placeholder="A name or a district" className={controlClass} />
          </Field>
        </div>
        <Field label="Chamber">
          <select name="chamber" defaultValue={search.chamber} className={controlClass}>
            <option value="">Either</option>
            <option value="H">House</option>
            <option value="S">Senate</option>
          </select>
        </Field>
        <Field label="County">
          <select name="county" defaultValue={search.county} className={controlClass}>
            <option value="">Any county</option>
            {data.facets.counties.map((county) => (
              <option key={county} value={county}>
                {county}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex items-end">
          <button type="submit" className={buttonClass}>
            <SearchMark />
            Search
          </button>
        </div>
      </form>

      <div className="mt-6">
        <MembersPager search={search} page={data.page} pages={data.pages} total={data.total} />
      </div>

      {data.items.length === 0 ? (
        <p className="mt-8 text-muted">No legislator matched. Try a last name, or set the chamber back to either.</p>
      ) : (
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-raised">
          {data.items.map((member) => {
            const place = [member.county, member.district ? `District ${member.district}` : ""].filter(Boolean).join(" · ");
            return (
              <li key={member.id}>
                <Link to="/member/$personId" params={{ personId: member.id }} className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-paper">
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{member.name}</span>
                      <SideMark side={member.party} />
                      {member.former ? <span className="text-sm text-muted">Former</span> : null}
                    </span>
                    {place ? <span className="mt-1 block text-sm text-muted">{place}</span> : null}
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm tabular-nums text-muted">
                      {member.billCount}
                      <span className="sr-only"> bills</span>
                    </span>
                    <span className="mt-1 block text-sm text-muted">{member.chamber}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {data.pages > 1 ? (
        <div className="mt-6">
          <MembersPager search={search} page={data.page} pages={data.pages} total={data.total} />
        </div>
      ) : null}
    </div>
  );
}

function MembersPager({
  search,
  page,
  pages,
  total,
}: {
  search: { q: string; chamber: string; county: string; page: number };
  page: number;
  pages: number;
  total: number;
}) {
  return (
    <Pager
      page={page}
      pages={pages}
      total={total}
      unit="members"
      note="last name"
      previous={
        page > 1 ? (
          <Link to="/members" search={{ q: search.q, chamber: search.chamber, county: search.county, page: page - 1 }} aria-label="Previous page" className={pageLink}>
            <PageWord direction="back">Previous</PageWord>
          </Link>
        ) : undefined
      }
      next={
        page < pages ? (
          <Link to="/members" search={{ q: search.q, chamber: search.chamber, county: search.county, page: page + 1 }} aria-label="Next page" className={pageNext}>
            <PageWord direction="forward">Next</PageWord>
          </Link>
        ) : undefined
      }
    />
  );
}