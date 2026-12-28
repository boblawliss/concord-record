import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { BillList } from "@/components/bill-row";
import { CopyLink, MailLink, SideMark, sectionClass } from "@/components/shell";
import { loadMember } from "@/lib/legislature/api";

export const Route = createFileRoute("/member/$personId")({
  loader: async ({ params }) => {
    const member = await loadMember({ data: params.personId });
    if (!member) throw notFound();
    return member;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `${loaderData.name} · Concord Record` : "Member · Concord Record" }],
  }),
  notFoundComponent: () => (
    <div>
      <h1 className="font-serif text-3xl font-medium">That member is not on the current roster.</h1>
      <Link to="/members" search={{ q: "", chamber: "", county: "", page: 1 }} className="mt-4 inline-block text-accent">
        Back to legislators
      </Link>
    </div>
  ),
  component: MemberPage,
});

function MemberPage() {
  const member = Route.useLoaderData();
  const place = [member.city, member.county].filter(Boolean).join(", ");

  return (
    <article>
      <p className="text-sm font-medium text-muted">
        <Link to="/members" search={{ q: "", chamber: "", county: "", page: 1 }} className="text-accent">
          Legislators
        </Link>
      </p>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="flex flex-wrap items-baseline gap-x-3 gap-y-2 font-serif text-4xl font-medium tracking-tight">
          {member.name}
          <SideMark side={member.partyCode} large />
        </h1>
        <CopyLink />
      </div>
      <p className="mt-2 text-muted">
        {[member.chamber, member.party, member.district ? `District ${member.district}` : "", place].filter(Boolean).join(" · ")}
      </p>
      {member.former ? <p className="mt-2 text-sm font-medium text-muted">Former legislator. Not on the current roster, and the contact details may be out of date.</p> : null}
      {member.email ? (
        <p className="mt-2">
          <MailLink email={member.email} className="text-sm font-medium text-accent" />
        </p>
      ) : null}
      <h2 className={`mt-10 ${sectionClass}`}>Sponsored bills</h2>
      {member.bills.length === 0 ? (
        <p className="mt-3 text-muted">No sponsored bills in this session table.</p>
      ) : (
        <div className="mt-3">
          <BillList bills={member.bills} roleFor={(bill) => (bill.prime ? "Prime sponsor" : "Co-sponsor")} />
        </div>
      )}
    </article>
  );
}
