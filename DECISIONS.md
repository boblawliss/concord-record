# Decision log

Newest first. When you change one of these, add a new entry. Do not silently rewrite history.

The date is when the choice was made in this project, not the legislative date of a bill.

## 2026-12-28 — A refresh merges sessions instead of replacing them

The gc.nh.gov dump now covers only the 2027 session, so a plain refresh deleted every 2025 and 2026 bill. The ingest now merges. Every bill year the dump publishes is replaced, and every other year stays as it was. Bill ids start with the year, so they never collide. Meetings are kept by id. A legislator who left but sponsored a bill on the record is kept and marked former. They are hidden from the Legislators directory, appear in a name search with a "Former" label, and keep a working page. The raw dumps of the earlier session are archived in `data/raw/2025-2026/`.

No page names a year any more. A blank year in the bills address means the newest year on the record, and the Session year menu is built from the data, with "All years" at the end.

## 2026-12-04 — Week ahead is a table of the next seven days

This week looks back. Week ahead (`/ahead`) looks forward: every bill hearing, executive session, and work session from today through six days out, in one sortable table. It sits beside This week in the menu. Speak stays, because it explains how to take part and lists the boards. Week ahead is for someone who wants to scan, filter, and sort.

The filters are chamber (House and Senate by default), a date range (the next seven days by default, with a Today button), and a legislator. The legislator filter keeps bills that person sponsored or co-sponsored. The filters are in the address, so a filtered table can be shared. Sorting is not, because it is a way of reading, not a different list. Clicking a heading sorts by it first, and the earlier choices stay as tie-breakers. A sentence above the table spells out the whole order, and the headings in use carry 1, 2, 3, so a second sort does not look like it threw away the first. Undo last sort and Default sort go back. The default is chamber, then date and time.

The page's one dry line is "Committees meet on short notice. This is the notice." It is about the calendar, not a bill or a member.

A hearing's chamber is the chamber on its docket line. A hearing copied from the bill record takes the chamber of the bill's current committee.

The prime sponsor carries the same R, D, or Both mark as a bill row. A colored dot was tried and was too hard to read. Clicking the name lists every sponsor, with the prime sponsor in bold italics and each email. There is no phone number, because the public dump has none.

The summary is the official title, and it links to the bill. The bill text is a link to the official status page, which holds every version. The dump does not include a direct link to the current PDF, and this site does not guess one.

When the range is empty because the record ends before it, the page says so and offers the last week in the record. It does not show that week as if it were the next one.

## 2026-12-04 — This week says old bills still in motion

The second list on This week was titled "Still in motion." It is now "Old bills still in motion." The list and the rule that the finishes come first are unchanged.

## 2026-12-04 — The favicon is the gold dome

The old mark was three bars, which read as a menu. The icon is now the State House dome: slate, paper, and a gold roof. It is a symbol, not an illustration on the page.

## 2026-12-02 — The header is The Unofficial NH General Court

"An unofficial record" was accurate and too long. The kicker is now "The Unofficial NH General Court." Unofficial is part of the name, so a visitor does not have to read a sentence to see it.

## 2026-12-02 — The header says unofficial, not rearranged

"Rearranged" still led with the official name, so it read as their subtitle. The kicker is now "An unofficial record of the General Court." The footer keeps "rearranged."

## 2026-12-02 — The header says rearranged

"New Hampshire General Court" alone could be read as the official site. The header now says it is rearranged, which is the same word as the footer. The line may wrap on a narrow screen.

## 2026-12-02 — Both stays purple, and the list mark is smaller

The plum wash read as brown. Both is a clearer purple, in the same border-and-wash treatment as the red and the blue. On a bill row and a sponsor, the mark is a size smaller, so it is a cue and not the thing you came to read. The title-sized mark is unchanged.

## 2026-12-02 — The party wash is the same color, mostly clear

A border alone was hard to see. The mark now has a wash of its own red, blue, or plum, mostly clear, so the paper shows through.

## 2026-12-02 — A party mark is a border, not a pastel

The pink and blue fills were the only bright patches on the paper. Republican, Democrat, and both parties are now a darker red, blue, or plum border with the same color for the letter. Independent stays a plain line.

## 2026-12-02 — A roll call shows the count, and the journal has the names

The docket records a floor tally, such as 192–164, and not how each member voted. Committee lines marked RC are the regular calendar, not a roll call, and they are left out. The count is on the bill. The link opens the House or Senate journal, which lists the names. Following a bill by email stays on the official page. The home page and the bill say to use Subscribe there.

## 2026-12-02 — A busy week says motion is not a result

Each front door already had one dry line. This week was the exception when the week had actions. The finishes stay listed first. The new clause only says the other bills have not finished. No new line on a bill, a person, a search that missed, or a sign-in.

## 2026-12-02 — Past hearings says the calendar forgets

The page still says these hearings already happened, and that a hearing you can attend is on Speak. The new clause is only that the official calendar moves on and this page does not.

## 2026-12-02 — A week section hides a count of zero or one

"Signed, vetoed, or ended" followed by 0 repeated the sentence underneath. One bill is already visible. The number appears only when there are two or more.

## 2026-12-02 — A blank week gets one clause

When nothing is dated in the last seven days, the page says the paper trail stops, then names the week it shows instead. It does not claim the legislature went home. The dates stay.

## 2026-12-02 — One dry clause on the board calendar

The title stays "The short official calendar." The new sentence is that a board meeting is useful and rarely why you came, then the page still points to Speak and Past hearings. No joke on a date, a bill, or a sign-in.

## 2026-12-02 — A finished bill does not ask you to weigh in

Sign-in forms and "how a hearing works" are for a bill that is still moving. A law, or a bill that ended, keeps the official page and Citizens Count. It does not invite testimony.

## 2026-12-02 — House stays on the right of a bill, including the title

The list puts the chamber on the right and the party mark by the number. The bill page had put House back beside the number. It is on the right again, at title size, with Copy link under it.

## 2026-12-02 — A title-sized bill number needs a title-sized chamber

On the bill page the number is the page title. House and the party mark were still the list size, so they looked pasted on. They sit on the same baseline, at a size that belongs with the title. A legislator's party mark does the same next to the name. Lists stay small.

## 2026-12-02 — The pages use one set of parts

Search buttons, page buttons, section titles, and topic chips are the same objects everywhere. Speak and Past hearings use one meeting row, and that row uses the same bill number, party mark, and chamber as a bill. The current page in the menu is marked for a screen reader. A keyboard outline is the same accent on every link and button. Counts say bills or hearings, not records.

## 2026-12-02 — The party mark stays on the bill, not the name under it

A bill row already shows R, D, or Both beside the number. Repeating it beside Jay D. Markell was the same fact twice. The names under the title are names only. On the bill's own sponsor list, each person still has the mark, because that row has no bill number.

## 2026-12-02 — A sponsor's party sits next to the name

The colored mark is the same one used on a bill and on a legislator. On the list it sits beside the one or two names that fit, and "and 5 more" stays words. On the bill, Prime or Co-sponsor stays on the right, and the letter is no longer repeated there. The default bills address is /bills. Year, still moving, and latest action are left off unless they were changed.

## 2026-12-02 — A hover stays inside the rounded card

The row highlight was a square, so it covered the round corners of the first and last bill. The list clips that highlight. The same clip is on legislators, past hearings, and the speak list.

## 2026-12-02 — A bill is one row, wherever it is shown

The bill list, a legislator's bills, the home page, and This week all use the same row. A person's own page adds one line the others do not: Prime sponsor or Co-sponsor. Hearings stay a meeting, not a bill. A copied search is a plain address, such as /members?q=Lino+M.+Avellani, with the blanks and the page number left off.

## 2026-12-02 — A number in the search box is still text

The address bar reads a bare 6 as a number, and the page was throwing that away. The search then showed everyone, which is why Abbas appeared for a district he is not in. A typed number is kept, on legislators, bills, and past hearings.

## 2026-12-02 — A district number has to match exactly

"6" used to match district 16 and district 60. "District 6" matched nobody, because the word district is not stored. A number now matches that district only, and the word district is ignored. House district numbers start over in each county, so the page says to choose the county too.

## 2026-12-02 — Legislators use the same kind of search as bills

The form is a labeled search, a chamber, and a county, then Search. County is a list because Rockingham and Belknap are counties, and a person will not guess that word. A district number goes in the search box, and it stays a box because House district 22 and Senate district 22 are different. A single-letter middle name is shown with a period. The roster is not consistent about that, and the page is.

## 2026-12-02 — Legislators are a directory, not a second bill list

The list is last name, and it says so. There is no Sort control. A directory has one order people look for, and a menu would only crowd the page buttons. The party chip sits beside the name, in the same colors as a bill. An independent gets the chip and no new color. County and district stay on the left. The bill count stays on the right, with House or Senate under it. The list pages like the others, twenty at a time.

## 2026-12-02 — A bill row reads title, people, status, topic

The number stays on top, because that is how the bills are told apart. On the bill list the party mark sits beside the number, and House, Senate, Resolution, or Amendment sits on the right. Under that line: the title, the sponsor names, then where it stands, then the official subject and the committee. The topic chips are last.

## 2026-12-02 — Sort does not say Sort on a narrow screen

The menu already says Latest action or Bill number, so the word Sort is there for a screen reader and not on the page. The page buttons stay full height. On a phone the count sits on its own line, and Sort, Previous, and Next stay on one line instead of wrapping.

## 2026-12-02 — Sponsor names are a line of their own

On a bill row, the subject and the committee stay quiet. The sponsor names are the normal dark type, on their own line, so they are not read as another topic. They are not links. The row opens the bill, and that page is where each name goes to the person. On a narrow screen the subject and the committee stack instead of wrapping into one dotted line.

## 2026-12-02 — The list does not say House twice

The word beside the number is the chamber. The gray line under a bill no longer repeats it. That line keeps the official subject, the committee, and the sponsors. The topic chip is a separate browse label, so it can still say Health when the official subject is narrower.

## 2026-12-02 — The chamber is a word, not a louder abbreviation

HB, SB, and the rest are not bolded. A louder prefix still has to be decoded. The number stays as Concord writes it, and a small word sits beside it: House, Senate, Resolution, or Amendment. A screen reader hears "House bill 112" and does not also hear the letters. The word is not colored. Previous and Next still say that, and are announced as the previous or next page.

## 2026-12-02 — Three marks, and the page buttons keep their words

A magnifying glass sits on Search. A small arrow marks a link that leaves the site. An envelope marks an email. Nothing else gets an icon. Previous and Next keep the words and gain a chevron. The brackets alone look like code, and the words are how this site talks.

## 2026-12-02 — The words are Sort and Search

Sort is the word people already know from other lists. Order sounds like a court order. The filter button says Search, not Apply or Submit. Apply sounds like an application, and Submit sounds like sending one. The same button on Past hearings says Search. Home and Legislators already did.

## 2026-12-02 — Order sits with the page buttons, not in the filter

Changing the sort is not a search. The control is on the same row as Previous and Next, and it takes effect as soon as it changes. Search keeps whatever sort is already chosen. The bottom of a long list has the page buttons only.

## 2026-12-02 — Bills can be ordered two ways

The bill list defaults to the latest docket line. The count says so. The other order is bill number, so a committee list reads HB 2 before HB 10. An exact bill number still comes first either way. Past hearings, Speak, and This week stay in time order and have no sort control.

## 2026-12-02 — A sponsor mark is a small chip, not a painted row

A bill list shows R, D, or Both from the parties already stored on the sponsors. Lower case is treated as the same party. A blank party is ignored. An independent alone gets no chip. An independent alongside Republicans or Democrats counts as Both.

The chip is letters plus a color, so it still reads without the color. Republican red is not the brick used for Ended. Democratic blue is not the spruce used for links. The row itself stays paper. The chip is inside the link, so it opens the bill. The sponsor list on that page includes the email. The public dump has no phone numbers, so none are shown.

## 2026-12-02 — Color means a bill's life, and the archive steps back

The home page no longer leads with counts of the archive. Those numbers described the files, not a job. The kicker "House and Senate, kept" is gone for the same reason.

On a bill, the sentence is the page. House status, Senate status, and the subject box are gone. The topic chip already names the subject. What remains is the chamber, the committees, the chapter, and the hearing.

The official docket is closed until someone opens "Official record." The glossary stays inside it, so the codes appear when the official lines do.

Color is used in two places only. "Became law" is green and "Ended" is brick, on that word alone, in lists and on the bill. Still moving and waiting stay in the existing ink. The Speak card on the home page has a spruce edge. Topics are not colored.

## 2026-12-02 — Copy link is on a bill and on a legislator only

The address is already the shareable link, and people do not copy it, especially on a phone. A bill page and a legislator's page each have one **Copy link** control. It copies the address of that page and says "Link copied." There is no row of social icons. Speak, This week, the home page, and the lists do not get the control.

## 2026-12-02 — A bad import fails at startup, and the sentence has tests

The JSON used to be parsed and asserted into a type. A missing field or a broken file would surface as a crash on whichever page touched it first. `corpus.ts` now checks the fields a page will read, and throws `CorpusError` with the file name and the record. The server does not start on a half-loaded corpus.

`npm test` includes `src/lib/legislature/*.test.ts`. Those tests lock the status sentence, the glossary, the Eastern clock, the Citizens Count year, and the current snapshot, including HB 112. The app-template tests are still there and are not about this product.

The product was already DRY where it counts: one `describeBill`, one glossary, one place that builds the outside links. Repeated link markup in the pages is a few lines and was left alone. Pulling it into a component would not remove a rule, only a line of JSX.

## 2026-12-02 — Speak keeps one dry sentence, even when the list is full

The empty calendar already says Concord is quiet, which is not the same as finished. That line disappears once hearings are scheduled. The page then needs its own sentence, because that is when someone is about to stand up.

The sentence is: "You do not have to be a lawyer. You do have to be brief." It is the citizen-legislature fact, not a joke about a bill, a member, or a vote. Do not add a second line of voice on this page.

## 2026-12-02 — The footer holds the official site, and the clock is Eastern

The General Court site and the board calendar are not jobs a newcomer starts with, so they stay out of the menu. Both are in the footer: a link to gc.nh.gov, and Boards and commissions, which is still `/schedule`.

"Record read" was printing the clock digits as stored. The ingest ran in UTC and did not say so, so 03:39 UTC was shown as 3:39 AM. The stamp is now UTC with a Z. The footer formats it in America/New_York and includes EST or EDT. Hearing dates are already Eastern wall times and still use `formatWhen`, which does not shift the clock.

## 2026-12-02 — The menu names the job, and Schedule leaves it

The home cards already said "Where you can still speak" and "What happened this week." The menu said Upcoming, Hearings, Schedule, and Members. A newcomer cannot tell Hearings from Schedule, and Members does not mean "who represents my town."

The menu is now Speak, This week, Bills, Past hearings, and Legislators. The routes did not move. Speak is still `/upcoming`. Past hearings is still `/hearings`. Legislators is still `/members`.

Schedule stays at `/schedule` and is linked from the home page as "Boards and commissions." It is not in the menu, because it is mostly boards and it sat beside Hearings as if it were the same list. Citizens Count and GovTrack do not put two calendars in the top menu. A hearing you can attend is Speak. A hearing that already happened is Past hearings.

Each of those pages says, in one or two sentences, what the list is and what it is not. Speak points at Past hearings. Past hearings points at Speak. Legislators says a town search matches a mailing address. The home page has a card, "Who represents my town," that leaves the site for Citizens Count.

Do not put Schedule back in the menu, and do not rename these to the filing-cabinet words.

## 2026-12-02 — Sign-in forms are links, not prefilled forms

The House remote testimony page requires an account before it shows a bill. The Senate form is an ASP.NET postback. Its bill dropdown stays disabled until a hearing date is chosen. Sending `?bill=HB112` does not select a bill.

We link both forms from the bill page and from Upcoming, and we tell the reader to pick the date and then the bill number. We do not post into either form.

## 2026-12-02 — Citizens Count is a link, not a data source

[Citizens Count](https://www.citizenscount.org/) already writes a staff summary of every bill, lists who represents a town (including city wards), and explains how to testify. They do not publish an API we found.

We link to their bill page, their testify guide, and their elected-officials list. We do not copy their summaries into our JSON. A copied summary would go stale and would hide whose words they are.

Their bill URL is `/bills/{number}-{year}`, lowercased, for example `/bills/hb-112-2025`. The year is the year on the docket's "Introduced" line, not the session year stored on the bill. Many bills in the current table are stored as 2026 and were introduced in 2025. A bare `/bills/hb-112` resolves to an older session and is the wrong bill. Their search page is fuzzy and has returned a different bill number, so we do not link the search.

A few resolutions still 404 because Citizens Count filed them under a later year than the introduction line. We accept that rather than guess a second year and risk the wrong bill.

## 2026-12-02 — Other legislative products stay outside

FastDemocracy, LegiScan, Bill Commons, and USLege also cover New Hampshire. The first three are account or API products. USLege is a paid hearing-video product. None of them is a drop-in civic layer.

LegiScan remains a possible future source for roll calls and bill text. It is not wired in. Do not scrape it, Citizens Count, or USLege to "complete" a page.

## 2026-12-02 — No State House drawing

A single-stroke capitol under the name was tried. At the size that fits the header it read as a sketch, and on a mid-width screen it crowded a title that was already wrapping. It was removed.

Do not replace it with a moose, a covered bridge, the state seal, or a photograph. The New Hampshire part of the design is the paper color and the spruce accent, not a picture.

## 2026-12-02 — The menu does not sit beside the title until 840px

At 640px the header became one row too early. "Concord Record" split across two lines, and the last nav item dropped onto its own row. Labels such as "This week" must stay on one line (`whitespace-nowrap`). The brand and the nav share a row only at `min-[840px]`. Below that, the nav is a left-aligned wrapping row under the title.

## 2026-12-02 — One dry line, and only when the page would be empty

The empty Upcoming page says Concord is quiet, which is not the same as finished, and then gives the date of the newest hearing. That is the allowed humor.

Do not add jokes to bill titles, votes, members, or the status sentence. People use those sentences to decide whether to show up.

## 2026-12-01 — Upcoming and This week are the two doors

A person trying to take part needs two lists the archive did not have:

1. Hearings dated today or later, with public hearings marked as the place to testify and executive sessions marked as the meeting where the committee votes.
2. Bills touched in the last seven days, with signed, vetoed, or ended bills separated from the ones still moving.

The official calendar cannot do the first list. Its short window is mostly boards and commissions, so those stay on Upcoming under a heading that says they are not bill hearings.

This week falls back to the newest week in the record when the last seven days are empty, and the page has to say it is doing that. In December 2026 the newest action in the snapshot was 23 October.

## 2026-12-01 — A town search is not "who represents my town"

Member search matches name, county, and the city on the mailing address. About 130 members use the State House in Concord as that address. Dunbarton is nobody's mailing city, so a search for Dunbarton correctly returns nothing and still does not mean the town has no representatives.

We do not infer a district from the town a legislator lives in. Merrimack 9 includes Bow and Hopkinton. Two of those representatives live in Bow, one in Hopkinton, one in Contoocook. Dunbarton is Merrimack 10 plus the floterial Merrimack 27, and its senator is not the person whose street happens to say Dunbarton.

Who represents a town, including wards, is Citizens Count's lookup. We link there from the members page.

## 2026-12-01 — Hearing rows show every topic, under the title

Topics are useful in the hearing list. Full names, not color codes or abbreviations. They sit on the bottom of the row so they can wrap. Time and place sit on the top right. The topic menu is alphabetical. One topic does not get a special layout. Several topics use the same chips.

## 2026-12-01 — Committees are grouped by chamber

The same committee name exists in the House and the Senate. A flat dropdown looked like duplicates. Options are grouped. Choosing a chamber of origin clears and filters the committee list on the client, without a new request, because the full list is already on the page.

## 2026-12-01 — Shorthand has a key, not only a tooltip

Docket lines use codes such as OTP, ITL, MA, VV, and room abbreviations. A tooltip alone fails on a phone. The bill page shows a key for the codes that appear on that bill, and a dotted word can be hovered or tapped. Matching is longest-first so a short code does not fire inside a longer word. "eff." must not match inside "effective."

## 2026-12-01 — One status sentence, from the whole docket

The sentence on the bill page, the lists, and a member's bills is the same sentence, produced by `describeBill`. It describes the action that decides the bill, not whichever line was written last.

The scanner walks the docket and keeps the highest rank: law, then dead (inexpedient to legislate, veto, died on the table), then tabled, then interim study, then an ought-to-pass vote. A committee report is a recommendation, not the chamber's vote. A pending motion and a minority report do not replace a later or higher outcome.

Do not add a second, friendlier summary beside it. Two sentences will drift.

## 2026-12-01 — Still moving is the default list

Most bills in a session are already finished. The bill list and the home topic counts default to bills `describeBill` still calls moving. A control switches to all. A search by bill number is not hidden by that filter.

## 2026-12-01 — A past hearing is not the next hearing

`nextHearing` on a bill is the latest hearing date we parsed, which is often in the past. The label is "Next hearing" only when that date is today or later in America/New_York. Otherwise it is "Last hearing on the record."

## 2026-12-01 — JSON files, not SQLite

The corpus is a snapshot that a refresh replaces: about 2,200 bills, 25,000 docket lines, and 8,600 hearing lines. SQLite, MySQL, and the template's Postgres (Neon or PGLite) would add a migration and a write path for data that is thrown away and rewritten.

The template's database and auth code stay in the repo because the app builder put them there. The product does not import them for bills. Do not start writing the corpus through `src/lib/db.ts`.

Search is an in-memory scan in `store.server.ts`. That is fine at this size. Revisit a database only if people need to save their own notes, or if many years of history are stored and queried together.

## 2026-12-01 — History stays in the General Court dump until we choose a second source

The dump we ingest is the current session tables, not the 1989-to-present archive. The official advanced bill status search goes back to 1989. LegiScan publishes New Hampshire datasets for recent years. Neither is ingested.

Do not add a second scraper because a page looks sparse in the off-session. Say the record's newest date instead.

## 2026-12-01 — The published site does not follow the workspace

A refresh rewrites JSON in this project. The site on grok.me stays on the last publish until someone publishes again. A scheduled refresh cannot press publish.

## 2026-12-01 — Topics are a small fixed list, not a model

`scripts/ingest-gc.py` assigns topics from subject codes and title words: Education, Housing, Criminal justice, and the rest of the list in that file. The labels are ordinary words a neighbor would type. We did not install Ollama. A local model can wait until someone wants a summary of the bill text itself. The status sentence is not that summary. It is a reading of the docket.
