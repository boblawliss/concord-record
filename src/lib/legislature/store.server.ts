import billsRaw from "../../data/legislature/bills.json?raw";
import docketsRaw from "../../data/legislature/dockets.json?raw";
import hearingsRaw from "../../data/legislature/hearings.json?raw";
import lookupsRaw from "../../data/legislature/lookups.json?raw";
import meetingsRaw from "../../data/legislature/meetings.json?raw";
import membersRaw from "../../data/legislature/members.json?raw";
import metaRaw from "../../data/legislature/meta.json?raw";
import { billPdfUrl, wasAmended } from "./billtext";
import { citizensCountUrl } from "./civic";
import { readBills, readDockets, readHearings, readLookups, readMeetings, readMembers, readMeta } from "./corpus";
import { addDays, chamberName, formatDay, formatSpan, formatWhen, generalLabel, kindLabel, roomOnly, todayInConcord, weekdayLabel } from "./format";
import { rollCalls } from "./rollcall";
import { describeBill, hearingFactLabel, lifeLabel, readDocketLine } from "./plain";
import { partyMark, sponsorSide } from "./side";
import { formatPerson } from "./name";
import { memberMatches, memberTerms } from "./member-query";
import { compareBills } from "./sort";
import { latestYear, matchesYear, yearOptions } from "./years";
import type { Outcome } from "./plain";
import type {
  AheadSearch,
  Bill,
  BillSearch,
  Hearing,
  HearingSearch,
  Meeting,
  TableSearch,
} from "./types";

const bills = readBills(billsRaw);
const dockets = readDockets(docketsRaw);
const hearings = readHearings(hearingsRaw);
const meetings = readMeetings(meetingsRaw);
const members = readMembers(membersRaw);
const lookups = readLookups(lookupsRaw);
lookups.topics.sort((a, b) => a.localeCompare(b));
const meta = readMeta(metaRaw);
// The record holds more than one session year. A blank year means the newest.
const newestYear = latestYear(bills.map((bill) => bill.year));
const yearChoices = yearOptions(bills);

const billsById = new Map(bills.map((bill) => [bill.id, bill]));
const membersById = new Map(members.map((member) => [member.id, member]));
const committeeName = new Map(lookups.committees.map((item) => [item.code, item.name]));
const haystacks = new Map<string, string>();
const outcomes = new Map<string, Outcome>();

const PAGE = 20;

function committee(code: string): string {
  return committeeName.get(code) ?? "";
}

function committeeChamber(code: string): "House" | "Senate" | "" {
  const lead = code[0]?.toUpperCase();
  if (lead === "H") return "House";
  if (lead === "S") return "Senate";
  return "";
}

function haystack(bill: Bill): string {
  const cached = haystacks.get(bill.id);
  if (cached) return cached;
  const text = [
    bill.number,
    bill.numberKey,
    bill.title,
    bill.subjectName,
    bill.lsrNo,
    bill.lsr,
    ...bill.topics,
    ...bill.sponsors.map((sponsor) => `${sponsor.name} ${sponsor.party}`),
    committee(bill.houseCommittee),
    committee(bill.senateCommittee),
    committee(bill.currentCommittee),
    ...(dockets[bill.id] ?? []).map((entry) => entry.text),
  ]
    .join(" ")
    .toLowerCase();
  haystacks.set(bill.id, text);
  return text;
}

function outcomeFor(bill: Bill): Outcome {
  const cached = outcomes.get(bill.id);
  if (cached) return cached;
  const outcome = describeBill(bill, dockets[bill.id] ?? []);
  outcomes.set(bill.id, outcome);
  return outcome;
}

function numberQuery(q: string): boolean {
  const compact = q.toLowerCase().replace(/[^a-z0-9]/g, "");
  return /^(?:hb|sb|hr|sr|hjr|sjr|hcr|scr|cacr|cac|lsr)\d{1,5}$/.test(compact) || /^\d{2,5}$/.test(compact);
}

function sponsorLead(bill: Bill): { leads: { name: string; party: string }[]; extra: number } {
  const named = bill.sponsors.filter((sponsor) => sponsor.name);
  const primes = named.filter((sponsor) => sponsor.prime);
  const lead = (primes.length ? primes : named.slice(0, 1)).slice(0, 2);
  return {
    leads: lead.map((sponsor) => ({ name: formatPerson(sponsor.name), party: partyMark(sponsor.party) })),
    extra: named.length - lead.length,
  };
}

function billHit(bill: Bill) {
  const outcome = outcomeFor(bill);
  return {
    id: bill.id,
    number: bill.number,
    title: bill.title || "Title is not in the current bill table",
    titled: bill.titled,
    year: bill.year,
    subjectName: bill.subjectName,
    status: generalLabel(bill.generalCode, bill.generalStatus),
    plain: outcome.sentence,
    life: lifeLabel(outcome.kind),
    origin: bill.origin,
    chamber: chamberName(bill.origin),
    topics: bill.topics,
    committee: committee(bill.currentCommittee) || committee(bill.houseCommittee) || committee(bill.senateCommittee),
    ...sponsorLead(bill),
    side: sponsorSide(bill.sponsors.map((sponsor) => sponsor.party)),
    lastAction: formatWhen(bill.lastAction),
  };
}

function matchesBill(bill: Bill, query: BillSearch, terms: string[], compact: string): boolean {
  if (!matchesYear(query.year, bill.year, newestYear)) return false;
  if (query.topic && !bill.topics.includes(query.topic)) return false;
  if (query.chamber && bill.origin !== query.chamber) return false;
  if (query.status && bill.generalCode !== query.status) return false;
  if (query.committee) {
    const codes = [bill.houseCommittee, bill.senateCommittee, bill.currentCommittee];
    if (!codes.includes(query.committee)) return false;
  }
  if (query.moving !== "all" && !numberQuery(query.q) && !outcomeFor(bill).moving) return false;
  if (!terms.length && !compact) return true;
  const hay = haystack(bill);
  const termsHit = terms.every((term) => hay.includes(term));
  const numberHit = compact.length > 1 && bill.numberKey.toLowerCase().includes(compact);
  return termsHit || numberHit;
}

export function getMeta() {
  return meta;
}

export function getHome() {
  const today = todayInConcord();
  const upcoming = meetings.filter((meeting) => !meeting.cancelled && meeting.start.slice(0, 10) >= today);
  const topicCounts = lookups.topics.map((topic) => ({
    name: topic,
    count: bills.filter((bill) => bill.year === newestYear && bill.titled && bill.topics.includes(topic) && outcomeFor(bill).moving).length,
  }));
  const recent = bills
    .filter((bill) => bill.titled)
    .slice()
    .sort((a, b) => (b.lastAction || "").localeCompare(a.lastAction || ""))
    .slice(0, 5)
    .map(billHit);
  return {
    meta,
    today,
    topicCounts,
    upcoming: upcoming.slice(0, 6).map(meetingCard),
    upcomingCount: upcoming.length,
    recent,
  };
}

function meetingCard(meeting: Meeting) {
  const cleaned = meeting.title
    .replace(/={2,}[^=]+={2,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const [name, ...rest] = cleaned.split(" : ");
  const room =
    meeting.room && (meeting.room.length > 24 || /room/i.test(meeting.room))
      ? meeting.room
      : meeting.room
        ? `Room ${meeting.room}`
        : "";
  const place = [meeting.building, room].filter(Boolean).join(", ") || rest.join(", ").trim();
  return {
    id: meeting.id,
    title: name.trim() || cleaned,
    kind: kindLabel(meeting.kind),
    cancelled: meeting.cancelled,
    when: meeting.startLabel
      ? `${meeting.dateLabel || formatWhen(meeting.start).split(" · ")[0]} · ${meeting.startLabel}${meeting.endLabel ? `–${meeting.endLabel}` : ""}`
      : formatWhen(meeting.start),
    day: meeting.start.slice(0, 10),
    place,
    officialUrl: meeting.officialUrl,
    agenda: meeting.agenda,
  };
}

export function searchBills(query: BillSearch) {
  const terms = query.q
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
  const compact = query.q.toLowerCase().replace(/[^a-z0-9]/g, "");
  const matched = bills.filter((bill) => matchesBill(bill, query, terms, compact));
  matched.sort((a, b) => compareBills(a, b, query.sort === "number" ? "number" : "recent", compact));
  const pages = Math.max(1, Math.ceil(matched.length / PAGE));
  const page = Math.min(query.page, pages);
  const start = (page - 1) * PAGE;
  return {
    total: matched.length,
    page,
    pages,
    // The year the list actually shows, so a blank year still selects the right option.
    year: query.year || String(newestYear),
    items: matched.slice(start, start + PAGE).map(billHit),
    facets: facets(),
  };
}

function facets() {
  const statuses = new Map<string, string>();
  const committees = new Map<string, string>();
  for (const bill of bills) {
    if (bill.generalCode) statuses.set(bill.generalCode, generalLabel(bill.generalCode, bill.generalStatus));
    for (const code of [bill.houseCommittee, bill.senateCommittee, bill.currentCommittee]) {
      const name = committee(code);
      if (code && name) committees.set(code, name);
    }
  }
  return {
    years: yearChoices,
    topics: lookups.topics.slice().sort((a, b) => a.localeCompare(b)),
    statuses: [...statuses.entries()]
      .map(([code, name]) => ({ code, name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    committees: [...committees.entries()]
      .map(([code, name]) => ({ code, name, chamber: committeeChamber(code) }))
      .sort((a, b) => a.chamber.localeCompare(b.chamber) || a.name.localeCompare(b.name)),
  };
}

export function getBill(id: string) {
  const bill = billsById.get(id);
  if (!bill) return null;
  const chronological = dockets[id] ?? [];
  const history = chronological.slice().reverse();
  const outcome = outcomeFor(bill);
  const today = todayInConcord();
  const related = hearings
    .filter((hearing) => hearing.billId === id)
    .slice()
    .sort((a, b) => (b.at || "").localeCompare(a.at || ""));
  return {
    id: bill.id,
    number: bill.number,
    title: bill.title || "Title is not in the current bill table",
    titled: bill.titled,
    year: bill.year,
    lsr: bill.lsr,
    lsrNo: bill.lsrNo,
    chamber: chamberName(bill.origin),
    subjectName: bill.subjectName,
    chapter: bill.chapter,
    status: generalLabel(bill.generalCode, bill.generalStatus),
    plain: outcome.sentence,
    life: lifeLabel(outcome.kind),
    houseStatus: bill.houseStatus,
    senateStatus: bill.senateStatus,
    houseCommittee: committee(bill.houseCommittee),
    senateCommittee: committee(bill.senateCommittee),
    currentCommittee: committee(bill.currentCommittee),
    topics: bill.topics,
    side: sponsorSide(bill.sponsors.map((sponsor) => sponsor.party)),
    sponsors: bill.sponsors.map((sponsor) => ({
      id: sponsor.id,
      name: sponsor.name ? formatPerson(sponsor.name) : "Not on the current roster",
      party: partyMark(sponsor.party),
      email: membersById.get(sponsor.id)?.email ?? "",
      prime: sponsor.prime,
      linked: Boolean(sponsor.name),
    })),
    officialUrl: bill.officialUrl,
    pdfUrl: billPdfUrl(bill),
    amended: wasAmended(chronological),
    citizensUrl: citizensCountUrl(bill.number, chronological, bill.year),
    hearingLabel: bill.nextHearing ? hearingFactLabel(bill.nextHearing, today) : "",
    nextHearing: bill.nextHearing ? formatWhen(bill.nextHearing) : "",
    nextPlace: bill.nextPlace,
    docket: history.map((entry) => ({
      when: formatWhen(entry.at),
      body: chamberName(entry.body),
      text: entry.text,
      reading: readDocketLine(entry.text, entry.body),
    })),
    rollCalls: rollCalls(history),
    hearings: related.map((hearing) => ({
      when: hearing.at ? formatWhen(hearing.at) : "Date not parsed",
      kind: kindLabel(hearing.kind),
      place: hearing.place,
      detail: hearing.detail,
      source: hearing.source,
    })),
  };
}

export function getSchedule() {
  const today = todayInConcord();
  const cards = meetings.map(meetingCard);
  return {
    meta,
    today,
    upcoming: cards.filter((meeting) => !meeting.cancelled && meeting.day >= today),
    earlier: cards.filter((meeting) => meeting.cancelled || meeting.day < today),
  };
}

export function searchHearings(query: HearingSearch) {
  const terms = query.q
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
  const matched = hearings.filter((hearing) => {
    const bill = billsById.get(hearing.billId);
    if (!bill) return false;
    if (query.topic && !bill.topics.includes(query.topic)) return false;
    if (query.kind && hearing.kind !== query.kind) return false;
    if (!terms.length) return true;
    const hay = `${bill.number} ${bill.title} ${hearing.detail} ${hearing.place} ${hearing.kind}`.toLowerCase();
    return terms.every((term) => hay.includes(term));
  });
  matched.sort((a, b) => (b.at || "").localeCompare(a.at || ""));
  const pages = Math.max(1, Math.ceil(matched.length / PAGE));
  const page = Math.min(query.page, pages);
  const start = (page - 1) * PAGE;
  return {
    total: matched.length,
    page,
    pages,
    topics: lookups.topics.slice().sort((a, b) => a.localeCompare(b)),
    items: matched.slice(start, start + PAGE).map((hearing) => {
      const bill = billsById.get(hearing.billId)!;
      return {
        billId: bill.id,
        number: bill.number,
        title: bill.title || "Title is not in the current bill table",
        when: hearing.at ? formatWhen(hearing.at) : "Date not parsed",
        kind: kindLabel(hearing.kind),
        place: roomOnly(hearing.place),
        side: sponsorSide(bill.sponsors.map((sponsor) => sponsor.party)),
        topics: bill.topics.slice().sort((a, b) => a.localeCompare(b)),
      };
    }),
  };
}

export function searchMembers(query: { q: string; chamber: string; county: string; page: number }) {
  const terms = memberTerms(query.q);
  const county = query.county.toLowerCase();
  const matched = members.filter((member) => {
    // The directory is the current roster. A former member turns up in a search.
    if (member.former && !terms.length) return false;
    if (query.chamber && member.chamber !== query.chamber) return false;
    if (county && member.county.toLowerCase() !== county) return false;
    return memberMatches(member, terms, formatPerson(member.name));
  });
  matched.sort(
    (a, b) => a.last.localeCompare(b.last, "en", { sensitivity: "base" }) || a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );
  const pages = Math.max(1, Math.ceil(matched.length / PAGE));
  const page = Math.min(query.page, pages);
  const start = (page - 1) * PAGE;
  return {
    total: matched.length,
    page,
    pages,
    facets: {
      counties: [...new Set(members.map((member) => member.county).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    },
    items: matched.slice(start, start + PAGE).map((member) => ({
      id: member.id,
      name: formatPerson(member.name),
      chamber: chamberName(member.chamber),
      party: partyMark(member.party),
      county: member.county,
      district: member.district,
      city: member.city,
      billCount: member.billCount,
      former: Boolean(member.former),
    })),
  };
}

export function getMember(id: string) {
  const member = membersById.get(id);
  if (!member) return null;
  const linked = member.bills
    .map((item) => {
      const bill = billsById.get(item.billId);
      if (!bill) return null;
      return { ...billHit(bill), prime: item.prime };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
  const code = partyMark(member.party);
  return {
    id: member.id,
    name: formatPerson(member.name),
    chamber: chamberName(member.chamber),
    party: code === "R" ? "Republican" : code === "D" ? "Democrat" : code === "I" ? "Independent" : member.party,
    partyCode: code,
    county: member.county,
    district: member.district,
    city: member.city,
    email: member.email,
    former: Boolean(member.former),
    bills: linked,
  };
}

function clock(iso: string): string {
  const parts = formatWhen(iso).split(" · ");
  return parts.length > 1 ? parts[1] : "";
}

function attendNote(kind: string): string {
  if (kind === "hearing") return "Public hearing. You can sign up to speak.";
  if (kind === "executive") return "Executive session. The committee votes. You can watch.";
  if (kind === "work") return "Work session. The committee talks through the bill. This is not the public hearing.";
  if (kind === "conference") return "Conference committee. The two chambers try to agree on one text.";
  return "Listed meeting. Check the notice for whether the public may speak.";
}

function groupByDay<T extends { day: string }>(items: T[], direction: "asc" | "desc") {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const list = groups.get(item.day) ?? [];
    list.push(item);
    groups.set(item.day, list);
  }
  return [...groups.entries()]
    .sort((a, b) => (direction === "asc" ? a[0].localeCompare(b[0]) : b[0].localeCompare(a[0])))
    .map(([day, grouped]) => ({ day, label: weekdayLabel(day), items: grouped }));
}

export function getUpcoming() {
  const today = todayInConcord();
  let newest = "";
  const upcoming = hearings.flatMap((hearing) => {
    const day = (hearing.at || "").slice(0, 10);
    if (day > newest) newest = day;
    if (!day || day < today) return [];
    const bill = billsById.get(hearing.billId);
    if (!bill) return [];
    const outcome = outcomeFor(bill);
    return [
      {
        billId: bill.id,
        number: bill.number,
        title: bill.title || "Title is not in the current bill table",
        plain: outcome.sentence,
        topics: bill.topics.slice().sort((a, b) => a.localeCompare(b)),
        day,
        time: clock(hearing.at),
        place: roomOnly(hearing.place),
        note: attendNote(hearing.kind),
        side: sponsorSide(bill.sponsors.map((sponsor) => sponsor.party)),
        speak: hearing.kind === "hearing",
        sort: `${hearing.kind === "hearing" ? "0" : hearing.kind === "work" ? "1" : "2"}-${hearing.at}`,
      },
    ];
  });
  upcoming.sort((a, b) => a.sort.localeCompare(b.sort));
  const calendar = meetings
    .filter((meeting) => !meeting.cancelled && meeting.start.slice(0, 10) >= today)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((meeting) => ({
      ...meetingCard(meeting),
      day: meeting.start.slice(0, 10),
      time: meeting.startLabel
        ? `${meeting.startLabel}${meeting.endLabel ? `–${meeting.endLabel}` : ""}`
        : clock(meeting.start),
    }));
  return {
    today,
    newestHearing: newest ? formatDay(newest) : "",
    days: groupByDay(
      upcoming.map(({ sort: _sort, ...item }) => item),
      "asc",
    ),
    calendar: groupByDay(calendar, "asc"),
  };
}

export function getWeek() {
  const today = todayInConcord();
  let newest = "";
  for (const bill of bills) {
    const day = (bill.lastAction || "").slice(0, 10);
    if (day > newest) newest = day;
  }
  const calendarStart = addDays(today, -6);
  const usingLatest = !newest || newest < calendarStart;
  const end = usingLatest && newest ? newest : today;
  const start = addDays(end, -6);
  const ended: ReturnType<typeof weekHit>[] = [];
  const moved: ReturnType<typeof weekHit>[] = [];
  for (const bill of bills) {
    const day = (bill.lastAction || "").slice(0, 10);
    if (!day || day < start || day > end) continue;
    const outcome = outcomeFor(bill);
    const hit = weekHit(bill, day);
    if (outcome.kind === "law" || outcome.kind === "dead") ended.push(hit);
    else moved.push(hit);
  }
  ended.sort((a, b) => b.day.localeCompare(a.day) || a.number.localeCompare(b.number));
  moved.sort((a, b) => b.day.localeCompare(a.day) || a.number.localeCompare(b.number));
  return {
    today,
    start,
    end,
    span: formatSpan(start, end),
    usingLatest,
    newestAction: newest ? formatDay(newest) : "",
    ended: groupByDay(ended, "desc"),
    moved: groupByDay(moved, "desc"),
    endedCount: ended.length,
    movedCount: moved.length,
  };
}

function weekHit(bill: Bill, day: string) {
  return { ...billHit(bill), day };
}

/**
 * One row per bill for the Bills Table-View. The next hearing is the earliest
 * one today or later, if the record has one yet. Sorting happens in the page,
 * so every matching bill is sent, not one page of them.
 */
export function getBillsTable(query: TableSearch) {
  const today = todayInConcord();
  const search: BillSearch = { q: query.q, topic: "", chamber: query.chamber, status: "", year: query.year, committee: "", moving: query.moving, sort: "number", page: 1 };
  const terms = query.q
    .toLowerCase()
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
  const compact = query.q.toLowerCase().replace(/[^a-z0-9]/g, "");

  const next = new Map<string, Hearing>();
  for (const hearing of hearings) {
    if (!hearing.at || hearing.at.slice(0, 10) < today) continue;
    const held = next.get(hearing.billId);
    if (!held || hearing.at < held.at) next.set(hearing.billId, hearing);
  }

  const rows = bills
    .filter((bill) => matchesBill(bill, search, terms, compact))
    .map((bill) => {
      const hearing = next.get(bill.id);
      return {
        id: bill.id,
        number: bill.number,
        title: bill.title || "Title is not in the current bill table",
        side: sponsorSide(bill.sponsors.map((sponsor) => sponsor.party)),
        // Prime sponsor first, then the rest in filing order.
        sponsors: bill.sponsors
          .slice()
          .sort((a, b) => Number(b.prime) - Number(a.prime) || a.seq - b.seq)
          .map((sponsor) => ({
            id: sponsor.id,
            name: sponsor.name ? formatPerson(sponsor.name) : "Not on the current roster",
            party: partyMark(sponsor.party),
            prime: sponsor.prime,
          })),
        nextAt: hearing?.at ?? "",
        nextDay: hearing ? weekdayLabel(hearing.at.slice(0, 10)) : "",
        nextTime: hearing ? clock(hearing.at) : "",
        nextPlace: hearing ? roomOnly(hearing.place) : "",
      };
    });

  return {
    year: query.year || String(newestYear),
    total: rows.length,
    withHearing: rows.filter((row) => row.nextAt).length,
    rows,
    facets: { years: yearChoices },
  };
}

/** The longest range Week ahead will list at once. */
const AHEAD_MAX_DAYS = 92;

const hearingChambers = new Map<Hearing, "H" | "S" | "">();

/**
 * Which chamber holds a hearing. A hearing parsed from the docket takes the
 * chamber of that docket line. A hearing from the bill record takes the
 * chamber of the bill's current committee, then the chamber it started in.
 */
function hearingChamber(hearing: Hearing, bill: Bill): "H" | "S" | "" {
  const cached = hearingChambers.get(hearing);
  if (cached !== undefined) return cached;
  const line = hearing.source === "docket" ? (dockets[bill.id] ?? []).find((entry) => entry.text.includes(hearing.detail)) : undefined;
  const body = line?.body === "H" || line?.body === "S" ? line.body : "";
  const lead = committeeChamber(bill.currentCommittee);
  const chamber = body || (lead === "House" ? "H" : lead === "Senate" ? "S" : bill.origin === "H" || bill.origin === "S" ? bill.origin : "");
  hearingChambers.set(hearing, chamber);
  return chamber;
}

export function getAhead(query: AheadSearch) {
  const today = todayInConcord();
  const from = query.from || today;
  let to = query.to || addDays(from, 6);
  if (to < from) to = from;
  if (to > addDays(from, AHEAD_MAX_DAYS - 1)) to = addDays(from, AHEAD_MAX_DAYS - 1);
  const member = query.member ? membersById.get(query.member) : undefined;

  let newest = "";
  const rows = hearings.flatMap((hearing) => {
    const day = (hearing.at || "").slice(0, 10);
    if (day > newest) newest = day;
    if (!day || day < from || day > to) return [];
    const bill = billsById.get(hearing.billId);
    if (!bill) return [];
    const chamber = hearingChamber(hearing, bill);
    if (query.chamber && chamber !== query.chamber) return [];
    if (member && !bill.sponsors.some((sponsor) => sponsor.id === member.id)) return [];
    // Every sponsor, in filing order. A sponsor who has left the roster has no
    // name in the dump, and a prime sponsor is still the prime sponsor.
    const listed = bill.sponsors.slice().sort((a, b) => a.seq - b.seq);
    const prime = listed.find((sponsor) => sponsor.prime);
    const nameOf = (name: string) => (name ? formatPerson(name) : "Not on the current roster");
    return [
      {
        key: `${bill.id}|${hearing.at}|${hearing.kind}|${hearing.place}`,
        chamber: chamberName(chamber),
        billId: bill.id,
        number: bill.number,
        numberKey: bill.numberKey,
        title: bill.title || "Title is not in the current bill table",
        officialUrl: bill.officialUrl,
        at: hearing.at,
        day: weekdayLabel(day),
        time: clock(hearing.at),
        kind: kindLabel(hearing.kind),
        place: roomOnly(hearing.place),
        side: sponsorSide(bill.sponsors.map((sponsor) => sponsor.party)),
        prime: prime ? nameOf(prime.name) : "",
        sponsors: listed.map((sponsor) => ({
          id: sponsor.id,
          name: nameOf(sponsor.name),
          linked: Boolean(sponsor.name),
          party: partyMark(sponsor.party),
          prime: sponsor.prime,
          email: membersById.get(sponsor.id)?.email ?? "",
        })),
      },
    ];
  });

  return {
    today,
    from,
    to,
    span: formatSpan(from, to),
    rolling: !query.from && !query.to,
    newest,
    newestLabel: newest ? formatDay(newest) : "",
    member: member ? { id: member.id, name: formatPerson(member.name) } : null,
    rows,
    members: members
      .map((person) => ({
        id: person.id,
        name: formatPerson(person.name),
        last: person.last,
        chamber: chamberName(person.chamber),
        party: partyMark(person.party),
        former: Boolean(person.former),
      }))
      .sort((a, b) => a.last.localeCompare(b.last, "en", { sensitivity: "base" }) || a.name.localeCompare(b.name)),
  };
}
