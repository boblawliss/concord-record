import { createFileRoute } from "@tanstack/react-router";
import { BillList } from "@/components/bill-row";
import { PageIntro, sectionClass } from "@/components/shell";
import { loadWeek } from "@/lib/legislature/api";

export const Route = createFileRoute("/week")({
  loader: () => loadWeek(),
  head: () => ({ meta: [{ title: "This week · Concord Record" }] }),
  component: WeekPage,
});

function WeekPage() {
  const data = Route.useLoaderData();

  return (
    <div>
      <PageIntro
        kicker="This week"
        title="What happened this week."
        lede={
          data.usingLatest
            ? `Nothing is dated in the last seven days. The paper trail stops at ${data.newestAction}, so this page shows ${data.span} instead.`
            : `Bills touched ${data.span}. What was signed, vetoed, or ended is listed first. Motion is not the same as a result.`
        }
      />

      <ActionList
        title="Signed, vetoed, or ended"
        count={data.endedCount}
        days={data.ended}
        empty={`Nothing was signed, vetoed, or ended ${data.span}.`}
      />
      <div className="mt-10">
        <ActionList
          title="Old bills still in motion"
          count={data.movedCount}
          days={data.moved}
          empty={`No other bill was touched ${data.span}.`}
        />
      </div>
    </div>
  );
}

function ActionList({
  title,
  count,
  days,
  empty,
}: {
  title: string;
  count: number;
  days: Array<{
    day: string;
    label: string;
    items: Array<{ id: string; number: string; title: string; plain: string; life: string }>;
  }>;
  empty: string;
}) {
  return (
    <section>
      <h2 className={sectionClass}>
        {title}
        {count > 1 ? <span className="ml-2 text-base font-normal text-muted">{count}</span> : null}
      </h2>
      {count === 0 ? (
        <p className="mt-3 text-muted">{empty}</p>
      ) : (
        <div className="mt-4 space-y-8">
          {days.map((day) => (
            <section key={day.day}>
              <h3 className="font-medium">{day.label}</h3>
              <div className="mt-3">
                <BillList bills={day.items} />
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
