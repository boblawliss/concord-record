import { useState } from "react";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { BillNumber, ChamberWord, CopyLink, MailLink, Offsite, SideMark, chipClass, lifeClass, sectionClass } from "@/components/shell";
import { loadBill } from "@/lib/legislature/api";
import { CITIZENS_TESTIFY, HOUSE_SIGN_IN, SENATE_SIGN_IN } from "@/lib/legislature/civic";
import { keyFor, splitOfficial, type Code } from "@/lib/legislature/shorthand";

export const Route = createFileRoute("/bill/$billId")({
  loader: async ({ params }) => {
    const bill = await loadBill({ data: params.billId });
    if (!bill) throw notFound();
    return bill;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData ? `${loaderData.number} · Concord Record` : "Bill · Concord Record" }],
  }),
  notFoundComponent: () => (
    <div>
      <h1 className="font-serif text-3xl font-medium">That bill is not in the record.</h1>
      <Link to="/bills" search={{ q: "", topic: "", chamber: "", status: "", year: "", committee: "", moving: "moving", sort: "recent", page: 1 }} className="mt-4 inline-flex h-11 items-center text-accent">
        Back to bills
      </Link>
    </div>
  ),
  component: BillPage,
});

function BillPage() {
  const bill = Route.useLoaderData();
  const year = String(bill.year);

  return (
    <article>
      <p className="text-sm font-medium text-muted">
        <Link to="/bills" search={{ q: "", topic: "", chamber: "", status: "", year, committee: "", moving: "moving", sort: "recent", page: 1 }} className="text-accent">
          Bills
        </Link>
        {" · "}
        {bill.year} session · LSR {bill.lsrNo || bill.lsr}
      </p>
      <div className="mt-3 flex items-start justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <h1 className="flex flex-wrap items-baseline gap-x-3 gap-y-2 font-serif text-4xl font-medium tracking-tight">
            <BillNumber number={bill.number} label={false} />
            <SideMark side={bill.side} large />
          </h1>
          {bill.pdfUrl ? (
            <Offsite href={bill.pdfUrl} className="text-base font-medium text-accent">
              {bill.amended ? "Bill PDF (as amended)" : "Bill PDF"}
            </Offsite>
          ) : null}
        </div>
        <div className="shrink-0 text-right">
          <ChamberWord number={bill.number} className="text-2xl text-muted" />
          <div className="mt-1">
            <CopyLink />
          </div>
        </div>
      </div>
      <p className="mt-3 max-w-3xl text-xl leading-snug text-ink">{bill.title}</p>
      <p className="mt-4 max-w-3xl text-lg font-medium leading-snug">{bill.plain}</p>
      <p className="mt-1 text-sm font-medium text-muted">
        <span className={lifeClass(bill.life)}>{bill.life}</span>
        {" · "}
        {bill.status}
      </p>

      {bill.topics.length ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {bill.topics.map((topic) => (
            <li key={topic}>
              <Link
                to="/bills"
                search={{ q: "", topic, chamber: "", status: "", year: "", committee: "", moving: "moving", sort: "recent", page: 1 }}
                className={`inline-flex hover:bg-accent hover:text-accent-fg ${chipClass}`}
              >
                {topic}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      <dl className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Fact label="Chamber of origin" value={bill.chamber} />
        <Fact label="House committee" value={bill.houseCommittee || "None listed"} />
        <Fact label="Senate committee" value={bill.senateCommittee || "None listed"} />
        {bill.chapter ? <Fact label="Chapter" value={bill.chapter} /> : null}
        {bill.nextHearing ? (
          <Fact label={bill.hearingLabel} value={`${bill.nextHearing}${bill.nextPlace ? ` · ${bill.nextPlace}` : ""}`} />
        ) : null}
      </dl>

      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
        <Offsite href={bill.officialUrl} className="text-accent">
          Open the official bill status page
        </Offsite>
        {bill.life === "Became law" || bill.life === "Ended" ? (
          <Offsite href={bill.citizensUrl} className="text-accent">
            Citizens Count
          </Offsite>
        ) : null}
      </p>
      <p className="mt-2 max-w-3xl text-sm text-muted">Subscribe on that page if you want an email when this bill moves.</p>

      {bill.life === "Became law" || bill.life === "Ended" ? null : (
      <section className="mt-8 max-w-3xl">
        <h2 className={sectionClass}>Weigh in</h2>
        <p className="mt-2 text-sm text-muted">
          The forms cannot open on {bill.number}. Pick the hearing date, then the bill. The House form asks for an account first. Citizens Count writes the staff summary.
        </p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
          <Offsite href={HOUSE_SIGN_IN} className="text-accent">House sign-in</Offsite>
          <Offsite href={SENATE_SIGN_IN} className="text-accent">Senate sign-in</Offsite>
          <Offsite href={bill.citizensUrl} className="text-accent">Citizens Count</Offsite>
          <Offsite href={CITIZENS_TESTIFY} className="text-accent">How a hearing works</Offsite>
        </p>
      </section>
      )}

      <section className="mt-10">
        <h2 className={sectionClass}>Sponsors</h2>
        {bill.sponsors.length === 0 ? (
          <p className="mt-3 text-muted">No sponsors in the current roster file.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-raised">
            {bill.sponsors.map((sponsor) => (
              <li key={`${sponsor.id}-${sponsor.name}`} className="px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    {sponsor.linked ? (
                      <Link to="/member/$personId" params={{ personId: sponsor.id }} className="font-medium text-accent">
                        {sponsor.name}
                      </Link>
                    ) : (
                      <span>{sponsor.name}</span>
                    )}
                    <SideMark side={sponsor.party} />
                  </span>
                  <span className="shrink-0 text-sm text-muted">{sponsor.prime ? "Prime" : "Co-sponsor"}</span>
                </div>
                {sponsor.email ? <MailLink email={sponsor.email} className="text-sm font-medium text-accent" /> : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className={sectionClass}>Hearings</h2>
        {bill.hearings.length === 0 ? (
          <p className="mt-3 text-muted">No hearing, executive session, or work session line was found.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-raised">
            {bill.hearings.map((hearing, index) => (
              <li key={`${hearing.when}-${index}`} className="px-4 py-3">
                <p className="text-sm text-muted">
                  {hearing.kind} · {hearing.when}
                </p>
                <p className="mt-1">{hearing.place || hearing.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {bill.rollCalls.length ? (
        <section className="mt-10">
          <h2 className={sectionClass}>Recorded votes</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            The docket records the count, not each name. The journal lists who voted yea and nay.
          </p>
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-raised">
            {bill.rollCalls.map((call) => (
              <li key={`${call.url}-${call.motion}`} className="px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="text-sm text-muted">
                    {call.chamber} · {call.when}
                    {call.result ? ` · ${call.result}` : ""}
                  </p>
                  <p className="font-medium tabular-nums">
                    {call.yeas}–{call.nays}
                  </p>
                </div>
                <p className="mt-1">{call.motion}</p>
                <Offsite href={call.url} className="mt-2 text-sm font-medium text-accent">
                  {call.journal}
                </Offsite>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-10">
        {bill.docket.length === 0 ? (
          <p className="text-muted">No official lines for this bill.</p>
        ) : (
          <details>
            <summary className={`cursor-pointer ${sectionClass}`}>Official record</summary>
            <p className="mt-3 max-w-3xl text-sm text-muted">
              Newest action first. The sentence is a reading of that line. The gray text is the wording Concord used. Dotted words are codes. Hover one on a computer, or tap it.
            </p>
            <ol className="mt-4 space-y-4">
              {bill.docket.map((entry, index) => (
                <li key={`${entry.when}-${index}`} className="border-l-2 border-line pl-4">
                  <p className="text-sm text-muted">
                    {entry.when || "Undated"} · {entry.body}
                  </p>
                  {entry.reading ? <p className="mt-1">{entry.reading}</p> : null}
                  <OfficialLine text={entry.text} muted={Boolean(entry.reading)} />
                </li>
              ))}
            </ol>
            <Shorthand texts={bill.docket.map((entry) => entry.text)} />
          </details>
        )}
      </section>
    </article>
  );
}

function OfficialLine({ text, muted }: { text: string; muted: boolean }) {
  const parts = splitOfficial(text);
  return (
    <p className={muted ? "mt-1 text-sm text-muted" : "mt-1"}>
      {parts.map((part, index) =>
        part.kind === "text" ? (
          <span key={index}>{part.value}</span>
        ) : (
          <CodeMark key={index} code={part.code}>
            {part.value}
          </CodeMark>
        ),
      )}
    </p>
  );
}

function CodeMark({ code, children }: { code: Code; children: string }) {
  const [pinned, setPinned] = useState(false);
  const [hover, setHover] = useState(false);
  const open = pinned || hover;
  return (
    <span className="relative inline" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${children}, ${code.title}. ${code.plain}`}
        onClick={() => setPinned((value) => !value)}
        className="inline border-0 bg-transparent p-0 font-inherit text-ink underline decoration-faint decoration-dotted underline-offset-4"
      >
        {children}
      </button>
      {open ? (
        <span role="tooltip" className="absolute left-0 top-full z-20 mt-1 w-64 max-w-[70vw] rounded-lg border border-line bg-raised px-3 py-2 text-left text-sm font-normal text-ink">
          <span className="font-medium">{code.title}. </span>
          {code.plain}
        </span>
      ) : null}
    </span>
  );
}

function Shorthand({ texts }: { texts: string[] }) {
  const key = keyFor(texts);
  if (key.phrases.length === 0 && key.codes.length === 0) return null;
  return (
    <section className="mt-8 rounded-3xl border border-line bg-raised px-4 py-4 sm:px-5">
      <h3 className="font-serif text-xl font-medium">Shorthand on this bill</h3>
      <p className="mt-1 text-sm text-muted">The codes and phrases that appear in the official lines above.</p>
      {key.phrases.length ? (
        <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {key.phrases.map((phrase) => (
            <div key={phrase.id}>
              <dt className="font-medium">{phrase.label}</dt>
              <dd className="mt-1 text-sm text-muted">{phrase.plain}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {key.codes.length ? (
        <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-2">
          {key.codes.map((code) => (
            <div key={code.id}>
              <dt className="font-medium">
                {code.label}
                <span className="font-normal text-muted"> · {code.title}</span>
              </dt>
              <dd className="mt-1 text-sm text-muted">{code.plain}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-line bg-raised px-4 py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 font-medium">{value}</dd>
    </div>
  );
}
