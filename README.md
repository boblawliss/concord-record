# Concord Record

A readable archive of the New Hampshire House and Senate. The official site at [gc.nh.gov](https://gc.nh.gov) shows about a week of the calendar and hides the docket behind another click. This site keeps the bills, the hearing lines, and the published schedule in one place, and says in one sentence where each bill stands.

It is not an official General Court site. The public copy is [concord-record.grok.me](https://concord-record.grok.me).

## Read this first if you are changing the app

Humans and agents should read [DECISIONS.md](DECISIONS.md) before changing behavior, and [USE-CASES.md](USE-CASES.md) before changing a page or the menu. The decision log is why the data is JSON, why a bill has one status sentence, and why a town search does not mean "who represents this town." The use cases are who the site is for and which door they actually use.

`AGENTS.md` is the app-builder sandbox contract (ports, preview, what not to delete). It is not the product spec. When the two disagree about the product, `DECISIONS.md` wins. When they disagree about how the sandbox runs, `AGENTS.md` wins.

Do not redesign the visual system, add accounts, or switch the corpus to a database unless a decision in `DECISIONS.md` is being deliberately reversed. Say so in that file when you reverse one.

## Run

```bash
npm install
npm run dev
```

The dev server listens on port 8080. `npm run typecheck` and `npm test` should pass before a change is called done. The legislature tests cover the status sentence, the glossary, the Eastern clock, and the shape of the JSON. A broken file fails at startup with the file name and the record, instead of crashing later on a random page.

`npm run build` also runs a database migration helper from the app template. This product does not use that database. Do not start storing bills there.

## Where the product code is

| Path | What it is |
|---|---|
| `src/routes/` | Pages. File routes: `/`, `/bills`, `/bill/$billId`, `/hearings`, `/upcoming`, `/week`, `/schedule`, `/members`, `/member/$personId`. |
| `src/components/shell.tsx` | Header, nav, page title, footer. |
| `src/lib/legislature/store.server.ts` | Loads the JSON and answers every page. |
| `src/lib/legislature/plain.ts` | The one-sentence status. Change this, and every page changes. |
| `src/lib/legislature/shorthand.ts` | Docket abbreviations, the visible key, and the hover or tap glossary. |
| `src/lib/legislature/civic.ts` | House and Senate sign-in links, and the Citizens Count URLs. |
| `src/lib/legislature/format.ts` | Dates, rooms, chamber names. Times are America/New_York. |
| `src/styles.css` | The only color and type tokens. |
| `scripts/ingest-gc.py` | Downloads the public General Court dumps and rewrites the JSON. |
| `src/data/legislature/` | The corpus the site actually serves. |
| `data/raw/` | The dumps, kept so a refresh can be checked. |

`.grok/` is builder tooling. It is not part of the legislative product. Do not put product rules there.

## Data

There is no SQLite database and no Postgres tables for bills. On startup the server reads six JSON files into memory: bills, dockets, hearings, meetings, members, and lookups. Search is a scan of that memory, not a SQL query.

A refresh replaces the files. It does not insert rows. The files currently in the repo are a snapshot. `src/data/legislature/meta.json` says when they were read.

The ingest reads the public dump at `https://gc.nh.gov/dynamicdatadump/` plus the House and Senate calendar services. Run it with `python3 scripts/ingest-gc.py` from the repo root. It writes both `data/raw/` and `src/data/legislature/`.

The dump only holds the session now in progress, so a run **merges** rather than replaces: every bill year the dump publishes is replaced, and every other year already in `src/data/legislature/` is kept. Meetings are kept by id. A legislator who left but sponsored a bill on the record is kept and marked `former`. Raw dumps of an earlier session are archived by hand under `data/raw/<years>/` (currently `data/raw/2025-2026/`) and are not re-read. Running the ingest twice gives the same result.

## Pages

- **Home.** Search, then three doors: where you can still speak, what changed, and who represents your town. The town card leaves the site for Citizens Count. Topics below count bills that are still moving. Boards and commissions are lower on the page, not in the menu.
- **This week** (`/week`). Bills whose last action falls in the last seven days. Signed, vetoed, or ended bills are listed first. If nothing is dated in those seven days, the page says so and shows the newest week in the record instead. It must not pretend that older week is this week.
- **Speak** (`/upcoming`). Bill hearings dated today or later. A public hearing is where someone can testify. An executive session is where the committee votes and the public watches. If none are dated today or later, say Concord is quiet. The page points to Past hearings for the ones that already happened.
- **Bills.** Default filter is bills that are still moving. "All" shows the rest. Committee names repeat across chambers, so the menu groups House and Senate, and choosing a chamber filters the list.
- **Bill.** One sentence, the facts, sponsors, hearings, and the docket newest-first. The gray text is the official line. Dotted words are codes.
- **Past hearings** (`/hearings`). The archive parsed out of the docket, not the short official calendar. The page says these already happened.
- **Boards and commissions** (`/schedule`). The published House and Senate calendar. Not in the top menu. Linked from the footer and from the home page. Not the same list as hearings.
- **Legislators** (`/members`). Roster joined to sponsored bills. A town search matches the mailing city, and the page says so.

## Status sentences

`describeBill` in `plain.ts` reads the whole docket, not the last line. Lines compete, and a later line is not always the one that matters. Ranked outcomes, highest first: became law, killed or vetoed, tabled, interim study, then the chamber's last real vote. Pending motions and minority reports do not outrank a chamber vote.

The same sentence is the status on the bill page, the bill list, and a member's bills. Do not invent a second summary for one of those surfaces.

A hearing date in the past is "Last hearing on the record," never "Next hearing."

## Voice

Plain, short, and serious. One dry sentence is allowed when a page would otherwise be blank, for example: "Concord is quiet, which is not the same as finished."

Do not joke about a bill, a vote, a member, a party, or the status sentence. Those have to stay flat or the page stops being trustworthy.

## Links out

- Official bill status, already stored on each bill.
- [House sign-in](https://gc.nh.gov/house/committees/remotetestimony). An account is required before a bill can be chosen. Do not try to prefill it.
- [Senate sign-in](https://gc.nh.gov/remotecommittee/senate.aspx). The bill list stays disabled until a hearing date is chosen. A `?bill=` query does nothing.
- Citizens Count staff summary, built in `civic.ts` from the bill number and the year on the "Introduced …" docket line. Our session year field is often 2026 for a bill Citizens Count filed under 2025. Using the session year links the wrong year or a missing page.
- [How a hearing works](https://www.citizenscount.org/how-to/advocate/how-do-i-testify-person-public-hearing).
- [Who represents a town](https://www.citizenscount.org/elected-officials), from the members page. Do not rebuild that lookup from mailing addresses.

## Refresh and the published site

Updating the JSON in this repo does not update [concord-record.grok.me](https://concord-record.grok.me). The published site is a separate snapshot. After a refresh, someone has to publish again.

The daily job, when one is scheduled, updates this project. It cannot publish.

## What not to add without a new decision

- A database for the corpus.
- A town-to-district table inferred from where a legislator lives.
- A drawing of the State House, a moose, or a covered bridge.
- Jokes on official text.
- A second status sentence that can disagree with `describeBill`.
- Scraping Citizens Count, LegiScan, or USLege to replace the General Court dumps.
