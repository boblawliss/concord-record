#!/usr/bin/env python3
"""Download General Court public dumps and write the Concord Record corpus.

Sources (all published by gc.nh.gov, no login):
  https://gc.nh.gov/dynamicdatadump/
  SOAP GetEvents on the House and Senate CalendarWS.asmx services
  eventDetails.aspx for room, building, and the bill agenda

The dump only holds the session the General Court is working in. When it rolls
over, the old bills vanish from the source. So a run MERGES: every bill year the
dump publishes is replaced, and every other year already in src/data/legislature
is kept as it was. Meetings are kept by id. A legislator who left but sponsored a
bill on the record is kept and marked "former". The raw dumps of an earlier
session are archived by hand under data/raw/<years>/ and are never re-read.
"""

from __future__ import annotations

import json
import re
import time
import urllib.request
from html import unescape
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "data" / "legislature"
RAW = ROOT / "data" / "raw"
BASE = "https://gc.nh.gov"
UA = "ConcordRecord/0.1 (civic research; local legislative archive)"

KIND_BY_COLOR = {
    "#2980B9": "hearing",
    "#66A362": "meeting",
    "#D68100": "executive",
    "#FF3333": "conference",
    "#B74545": "standing",
    "#9933FF": "session",
}

TOPICS: list[tuple[str, dict]] = [
    (
        "Education",
        {
            "subjects": {"EDG", "EDF"},
            "committees": ("education",),
            "words": (
                "school",
                "student",
                "teacher",
                "pupil",
                "charter",
                "curriculum",
                "university",
                "college",
                "scholarship",
                "kindergarten",
            ),
        },
    ),
    (
        "Health",
        {
            "subjects": {"PMH", "WMM"},
            "committees": ("health", "human services", "elderly"),
            "words": (
                "medicaid",
                "medicare",
                "hospital",
                "opioid",
                "mental health",
                "vaccine",
                "nursing",
                "public health",
            ),
        },
    ),
    (
        "Housing",
        {
            "subjects": set(),
            "committees": ("housing",),
            "words": ("housing", "tenant", "landlord", "homeless", "rent control", "dwelling"),
        },
    ),
    (
        "Energy",
        {
            "subjects": {"ENU"},
            "committees": ("energy", "science, technology"),
            "words": ("energy", "utility", "utilities", "solar", "renewable", "electricity", "net metering"),
        },
    ),
    (
        "Environment",
        {
            "subjects": {"ENC", "ENA", "FNG", "WAN", "AGR"},
            "committees": ("environment", "fish and game", "agriculture", "resources, recreation"),
            "words": ("water", "pollution", "conservation", "wildlife", "waste", "climate", "forest"),
        },
    ),
    (
        "Criminal justice",
        {
            "subjects": {"CCP", "POL"},
            "committees": ("criminal", "public safety"),
            "words": ("bail", "sentencing", "felony", "misdemeanor", "parole", "firearm", "prison"),
        },
    ),
    (
        "Taxes and budget",
        {
            "subjects": {"TAL", "TAS", "AGE"},
            "committees": ("ways and means",),
            "words": ("tax", "taxation", "revenue", "appropriation", "budget"),
        },
    ),
    (
        "Elections",
        {
            "subjects": {"ELE"},
            "committees": ("election",),
            "words": ("election", "ballot", "voter", "campaign", "primary"),
        },
    ),
    (
        "Local government",
        {
            "subjects": {"MUN", "COU", "ZAP"},
            "committees": ("municipal", "county government"),
            "words": ("municipality", "municipalities", "zoning", "planning board", "selectboard"),
        },
    ),
    (
        "Transportation",
        {
            "subjects": {"TRA", "MOT"},
            "committees": ("transportation", "public works"),
            "words": ("highway", "roadway", "motor vehicle", "license plate", "transit", "bridge"),
        },
    ),
    (
        "Labor",
        {
            "subjects": {"EPR", "WCU", "RET"},
            "committees": ("labor",),
            "words": ("wage", "employee", "employer", "unemployment", "retirement", "workers' compensation"),
        },
    ),
    (
        "Children and families",
        {
            "subjects": {"CHI", "DOM"},
            "committees": ("children", "family"),
            "words": ("child", "children", "minor", "custody", "adoption", "childcare", "dcyf"),
        },
    ),
]


def fetch(url: str, data: bytes | None = None, headers: dict | None = None) -> bytes:
    h = {"User-Agent": UA, "Accept": "*/*"}
    if headers:
        h.update(headers)
    last: Exception | None = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, data=data, headers=h)
            with urllib.request.urlopen(req, timeout=90) as res:
                return res.read()
        except Exception as exc:
            last = exc
            if attempt == 2:
                raise
            time.sleep(2 * (attempt + 1))
    raise last if last else RuntimeError(url)


def dump(name: str) -> list[str]:
    path = RAW / name
    try:
        path.write_bytes(fetch(f"{BASE}/dynamicdatadump/{name}"))
    except Exception as exc:
        if not path.exists() or path.stat().st_size == 0:
            raise
        print(f"keeping previous {name}: {exc}")
    text = path.read_text(encoding="utf-8-sig", errors="replace")
    return [line for line in text.splitlines() if line.strip()]


def sentence(value: str) -> str:
    value = re.sub(r"\s+", " ", value).strip()
    if not value:
        return ""
    if value.isupper():
        return value[:1] + value[1:].lower()
    return value


def parse_dt(value: str) -> datetime | None:
    value = re.sub(r"\s+", " ", value).strip()
    if not value:
        return None
    for fmt in ("%m/%d/%Y %I:%M:%S %p", "%m/%d/%Y %I:%M %p", "%m/%d/%Y"):
        try:
            return datetime.strptime(value, fmt)
        except ValueError:
            continue
    return None


def iso(dt: datetime | None) -> str:
    return dt.strftime("%Y-%m-%dT%H:%M:%S") if dt else ""


def pretty_number(number: str) -> str:
    compact = re.sub(r"\s+", "", number).upper()
    match = re.match(r"([A-Z]+)(\d+)(.*)", compact)
    if not match:
        return compact or number.strip()
    suffix = match.group(3)
    return f"{match.group(1)} {int(match.group(2))}{suffix}"


def norm_number(number: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", number.upper())


def lookup(rows: list[str]) -> dict[str, str]:
    out: dict[str, str] = {}
    for row in rows:
        parts = row.split("|")
        if len(parts) >= 2 and parts[0].strip():
            out[parts[0].strip()] = parts[1].strip()
            out[parts[0].strip().lstrip("0") or "0"] = parts[1].strip()
    return out


def code_name(table: dict[str, str], code: str) -> str:
    code = code.strip()
    if not code:
        return ""
    return table.get(code) or table.get(code.lstrip("0") or "0") or ""


def resolve_text_ids(bills: list[dict], previous: dict[str, dict]) -> None:
    """
    Give each bill the id gc.nh.gov uses for its text (billText.aspx?id=...).
    For 2025 and 2026 the id is the LSR number followed by the year, with no
    padding. From 2027 it is not derivable, so read it off the bill's own status
    page once, and keep it on later runs.
    """
    pending: list[dict] = []
    for bill in bills:
        if bill["year"] <= 2026:
            bill["textId"] = f"{int(bill['lsr'])}{bill['year']}"
            continue
        kept = previous.get(bill["id"], {}).get("textId")
        if kept:
            bill["textId"] = kept
        else:
            pending.append(bill)
    if not pending:
        return

    def look_up(bill: dict) -> str:
        page = fetch(bill["officialUrl"]).decode("utf-8", "replace")
        match = re.search(r"billText\.aspx\?id=(\d+)", page)
        return match.group(1) if match else ""

    # Be gentle: the status pages throttle a burst of requests. Go a few at a
    # time, and stop after a run of failures. Whatever is missing is looked up
    # again on the next refresh, and until then that bill simply has no PDF link.
    print(f"looking up text ids for {len(pending)} bills")
    failures_in_a_row = 0
    for start in range(0, len(pending), 3):
        batch = pending[start : start + 3]
        with ThreadPoolExecutor(max_workers=3) as pool:
            futures = {pool.submit(look_up, bill): bill for bill in batch}
            for future in as_completed(futures):
                bill = futures[future]
                try:
                    bill["textId"] = future.result()
                    failures_in_a_row = 0
                except Exception as exc:
                    print("text id failed", bill["id"], exc)
                    bill["textId"] = ""
                    failures_in_a_row += 1
        if failures_in_a_row >= 6:
            print("too many failures in a row; the rest are left for the next refresh")
            for bill in pending[start + 3 :]:
                bill["textId"] = ""
            return
        time.sleep(0.5)


def read_previous(name: str, empty):
    """The corpus file as the last run left it, or `empty` on a first run."""
    path = OUT / name
    if not path.exists():
        return empty
    return json.loads(path.read_text(encoding="utf-8"))


def union_by_code(previous: list[dict], current: list[dict]) -> list[dict]:
    """Lookup rows from both runs. A code in both takes the newer row."""
    merged = {item["code"]: item for item in previous}
    merged.update({item["code"]: item for item in current})
    return list(merged.values())


def soap_events(path: str) -> list[dict]:
    body = """<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tns="https://www.gencourt.state.nh.us/">
  <soap:Body><tns:GetEvents /></soap:Body>
</soap:Envelope>"""
    raw = fetch(
        f"{BASE}{path}",
        data=body.encode(),
        headers={
            "Content-Type": "text/xml; charset=utf-8",
            "SOAPAction": "https://www.gencourt.state.nh.us/GetEvents",
        },
    ).decode("utf-8", "replace")
    match = re.search(r"<GetEventsResult[^>]*>(.*?)</GetEventsResult>", raw, re.S)
    if not match:
        return []
    inner = unescape(match.group(1))
    data = json.loads(inner)
    return data if isinstance(data, list) else []


def span(html: str, element_id: str) -> str:
    match = re.search(rf'id="{element_id}"[^>]*>(.*?)</span>', html, re.S)
    if not match:
        return ""
    text = re.sub(r"<[^>]+>", "", match.group(1))
    return re.sub(r"\s+", " ", text).strip()


def fetch_detail(event_id: str, et: str) -> dict:
    urls = [
        f"{BASE}/house/schedule/eventDetails.aspx?event={event_id}&et={et}",
        f"{BASE}/senate/schedule/eventDetails.aspx?event={event_id}&et={et}",
    ]
    labels = (
        "pageBody_lblDate",
        "pageBody_lblTime",
        "pageBody_lblETime",
        "pageBody_lblBuilding",
        "pageBody_lblRoom",
        "pageBody_lblEvent",
    )
    html = ""
    official = urls[0]
    best = -1
    for url in urls:
        try:
            candidate = fetch(url).decode("utf-8", "replace")
        except Exception:
            continue
        score = sum(1 for element_id in labels if span(candidate, element_id))
        if score > best:
            best = score
            html = candidate
            official = url
    rows = []
    for time, number, title in re.findall(
        r"<tr[^>]*>\s*<td[^>]*>(.*?)</td>\s*<td[^>]*>.*?>(.*?)</a>\s*</td>\s*<td[^>]*>(.*?)</td>",
        html,
        re.S | re.I,
    ):
        rows.append(
            {
                "time": re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", time)).strip(),
                "number": re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", number)).strip(),
                "title": re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", title)).strip(),
            }
        )
    return {
        "dateLabel": span(html, "pageBody_lblDate"),
        "startLabel": span(html, "pageBody_lblTime"),
        "endLabel": span(html, "pageBody_lblETime"),
        "building": span(html, "pageBody_lblBuilding"),
        "room": span(html, "pageBody_lblRoom"),
        "name": span(html, "pageBody_lblEvent"),
        "agenda": rows,
        "officialUrl": official,
    }


HEARING_RE = re.compile(
    r"(?P<kind>executive session|work session|public hearing|hearing)\s*:\s*(?P<rest>[^;]+)",
    re.I,
)


def hearing_from_text(text: str) -> dict | None:
    match = HEARING_RE.search(text)
    if not match:
        return None
    raw_kind = match.group("kind").lower()
    if "executive" in raw_kind:
        kind = "executive"
    elif "work" in raw_kind:
        kind = "work"
    else:
        kind = "hearing"
    rest = re.sub(r"\s+", " ", match.group("rest")).strip(" .")
    date_match = re.search(r"(\d{1,2}/\d{1,2}/\d{4})", rest)
    when = parse_dt(date_match.group(1)) if date_match else None
    time_match = re.search(r"(\d{1,2}:\d{2}\s*[ap]\.?m\.?)", rest, re.I)
    if when and time_match:
        clock = parse_dt(f"{date_match.group(1)} {time_match.group(1).replace('.', '')}")
        if clock:
            when = clock
    place = rest
    if date_match:
        place = rest[date_match.end() :].strip(" ,")
    return {"kind": kind, "at": iso(when), "place": place, "detail": rest}


def topics_for(title: str, subject: str, committee_names: list[str]) -> list[str]:
    hay = f"{title} {' '.join(committee_names)}".lower()
    found = []
    for name, rule in TOPICS:
        if subject in rule["subjects"]:
            found.append(name)
            continue
        if any(needle in " ".join(committee_names).lower() for needle in rule["committees"]):
            found.append(name)
            continue
        if any(re.search(rf"\b{re.escape(word)}\b", hay) for word in rule["words"]):
            found.append(name)
    return found


def main() -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)

    # Read what is already published before anything is rewritten.
    previous = {
        "bills": read_previous("bills.json", []),
        "dockets": read_previous("dockets.json", {}),
        "hearings": read_previous("hearings.json", []),
        "meetings": read_previous("meetings.json", []),
        "members": read_previous("members.json", []),
        "lookups": read_previous("lookups.json", {}),
    }

    subjects: dict[str, str] = {}
    for row in dump("SubjectCodes.txt"):
        parts = row.split("|")
        if len(parts) >= 3 and parts[1].strip():
            subjects[parts[1].strip()] = parts[2].strip()
    committees = {}
    for row in dump("Committees.txt"):
        code, name, *_ = row.split("|") + ["", ""]
        committees[code.strip()] = name.strip()
    general = {k.zfill(2): sentence(v) for k, v in lookup(dump("GeneralCodes.txt")).items()}
    body = {k.zfill(2): sentence(v) for k, v in lookup(dump("BodyStatusCodes.txt")).items()}
    counties = {k.zfill(2): v for k, v in lookup(dump("Counties.txt")).items() if len(k) <= 2}

    members_by_id: dict[str, dict] = {}
    for row in dump("legislators.txt"):
        parts = row.split("|")
        if len(parts) < 15:
            continue
        person_id = parts[0].strip()
        county = counties.get(parts[6].strip().zfill(2), "")
        district = parts[7].strip()
        members_by_id[person_id] = {
            "id": person_id,
            "name": " ".join(bit for bit in (parts[2].strip(), parts[3].strip(), parts[1].strip()) if bit),
            "last": parts[1].strip(),
            "chamber": parts[4].strip(),
            "party": parts[8].strip(),
            "county": county,
            "district": district,
            "city": parts[11].strip(),
            "email": parts[14].strip(),
        }

    sponsors: dict[str, list[dict]] = defaultdict(list)
    for row in dump("LsrSponsors.txt"):
        year, lsr, seq, person, prime = (row.split("|") + ["", "", "", "", ""])[:5]
        key = f"{year}-{lsr.zfill(4)}"
        person_id = person.strip()
        member = members_by_id.get(person_id)
        sponsors[key].append(
            {
                "id": person_id,
                "name": member["name"] if member else "",
                "party": member["party"] if member else "",
                "prime": prime.strip() == "1",
                "seq": int(seq or 0),
            }
        )
    for rows in sponsors.values():
        rows.sort(key=lambda item: (not item["prime"], item["seq"], item["name"]))

    dockets: dict[str, list[dict]] = defaultdict(list)
    number_votes: dict[str, Counter] = defaultdict(Counter)
    for row in dump("Docket.txt"):
        year, lsr, status_at, number, chamber, description, updated = (row.split("|") + [""] * 7)[:7]
        key = f"{year}-{lsr.zfill(4)}"
        when = parse_dt(status_at) or parse_dt(updated)
        text = re.sub(r"\s+", " ", description).strip()
        dockets[key].append(
            {
                "at": iso(when),
                "body": chamber.strip(),
                "text": text,
            }
        )
        if number.strip():
            number_votes[key][norm_number(number)] += 1
    for rows in dockets.values():
        rows.sort(key=lambda item: item["at"])

    bills = []
    seen: set[str] = set()
    for row in dump("LSRs.txt"):
        p = row.split("|")
        if len(p) < 33:
            continue
        year, lsr = p[0], p[1].zfill(4)
        key = f"{year}-{lsr}"
        seen.add(key)
        number = pretty_number(p[10] or p[9] or p[3])
        title = re.sub(r"\s+", " ", p[2]).strip()
        committee_codes = [p[13], p[14], p[21], p[22], p[30]]
        committee_names = [committees.get(code, "") for code in committee_codes if committees.get(code)]
        next_at = parse_dt(p[31])
        last = dockets.get(key, [])
        bills.append(
            {
                "id": key,
                "year": int(year),
                "lsr": lsr,
                "lsrNo": p[8].strip(),
                "number": number,
                "numberKey": norm_number(number),
                "title": title,
                "origin": p[3].strip(),
                "subject": p[12].strip(),
                "subjectName": subjects.get(p[12].strip(), p[12].strip()),
                "chapter": p[11].strip().lstrip("0"),
                "houseCommittee": p[13].strip(),
                "senateCommittee": p[21].strip(),
                "currentCommittee": p[30].strip(),
                "houseStatus": body.get(p[16].strip().zfill(2), ""),
                "senateStatus": body.get(p[24].strip().zfill(2), ""),
                "generalStatus": general.get(p[29].strip().zfill(2), ""),
                "generalCode": p[29].strip().zfill(2),
                "nextHearing": iso(next_at),
                "nextPlace": re.sub(r"\s+", " ", p[32]).strip(),
                "sponsors": sponsors.get(key, []),
                "topics": topics_for(title, p[12].strip(), committee_names),
                "lastAction": last[-1]["at"] if last else "",
                "titled": True,
                "officialUrl": (
                    f"{BASE}/bill_status/legacy/bs2016/bill_status.aspx?"
                    f"lsr={int(lsr)}&sy={year}&txtsessionyear={year}&txtbillnumber={norm_number(number)}"
                ),
            }
        )

    for key, rows in dockets.items():
        if key in seen or not rows:
            continue
        year, lsr = key.split("-", 1)
        winner = number_votes[key].most_common(1)
        number = pretty_number(winner[0][0]) if winner else f"LSR {lsr}"
        bills.append(
            {
                "id": key,
                "year": int(year),
                "lsr": lsr,
                "lsrNo": "",
                "number": number,
                "numberKey": norm_number(number),
                "title": "",
                "origin": rows[-1]["body"] if rows[-1]["body"] in {"H", "S"} else "",
                "subject": "",
                "subjectName": "",
                "chapter": "",
                "houseCommittee": "",
                "senateCommittee": "",
                "currentCommittee": "",
                "houseStatus": "",
                "senateStatus": "",
                "generalStatus": "",
                "generalCode": "",
                "nextHearing": "",
                "nextPlace": "",
                "sponsors": [],
                "topics": [],
                "lastAction": rows[-1]["at"],
                "titled": False,
                "officialUrl": (
                    f"{BASE}/bill_status/legacy/bs2016/bill_status.aspx?lsr={int(lsr)}&sy={year}&txtsessionyear={year}"
                ),
            }
        )

    hearings = []
    seen_hearings: set[tuple] = set()

    def add_hearing(item: dict) -> None:
        token = (item["billId"], item["at"], item["kind"], item["place"][:40])
        if token in seen_hearings:
            return
        seen_hearings.add(token)
        hearings.append(item)

    by_id = {bill["id"]: bill for bill in bills}
    for bill in bills:
        if bill["nextHearing"]:
            add_hearing(
                {
                    "billId": bill["id"],
                    "at": bill["nextHearing"],
                    "kind": "hearing",
                    "place": bill["nextPlace"],
                    "detail": "Next hearing listed on the bill record",
                    "source": "bill",
                }
            )
        for entry in dockets.get(bill["id"], []):
            parsed = hearing_from_text(entry["text"])
            if not parsed:
                continue
            add_hearing(
                {
                    "billId": bill["id"],
                    "at": parsed["at"],
                    "kind": parsed["kind"],
                    "place": parsed["place"],
                    "detail": parsed["detail"],
                    "source": "docket",
                }
            )
    hearings.sort(key=lambda item: item["at"] or "0000")

    house_events = soap_events("/house/schedule/CalendarWS.asmx")
    senate_events = soap_events("/senate/schedule/CalendarWS.asmx")
    merged: dict[str, dict] = {}
    for chamber, events in (("house", house_events), ("senate", senate_events)):
        for event in events:
            url = event.get("url") or ""
            match = re.search(r"event=(\d+).*?et=(\d+)", url)
            if not match:
                continue
            event_id, et = match.group(1), match.group(2)
            slot = merged.setdefault(
                event_id,
                {
                    "id": event_id,
                    "et": et,
                    "chambers": [],
                    "title": re.sub(r"\s+", " ", event.get("title") or "").strip(),
                    "start": event.get("start") or "",
                    "end": event.get("end") or "",
                    "color": (event.get("backgroundColor") or "").upper(),
                },
            )
            if chamber not in slot["chambers"]:
                slot["chambers"].append(chamber)

    print(f"fetching {len(merged)} meeting details")
    details: dict[str, dict] = {}
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = {pool.submit(fetch_detail, item["id"], item["et"]): item["id"] for item in merged.values()}
        for future in as_completed(futures):
            event_id = futures[future]
            try:
                details[event_id] = future.result()
            except Exception as exc:
                print("detail failed", event_id, exc)
                details[event_id] = {}

    number_index: dict[str, str] = {}
    for bill in bills:
        if bill["titled"]:
            number_index.setdefault(bill["numberKey"], bill["id"])

    meetings = []
    for item in merged.values():
        detail = details.get(item["id"], {})
        title = detail.get("name") or item["title"]
        cancelled = "CANCELLED" in title.upper() or "CANCELLED" in item["title"].upper()
        clean = re.sub(r"^=+\s*(CANCELLED|REVISED)\s*=+\s*", "", title, flags=re.I).strip(" :")
        kind = KIND_BY_COLOR.get(item["color"], "meeting")
        agenda = []
        for row in detail.get("agenda") or []:
            key = norm_number(row["number"])
            agenda.append({**row, "number": pretty_number(row["number"]), "billId": number_index.get(key, "")})
        meetings.append(
            {
                "id": item["id"],
                "et": item["et"],
                "title": clean or title,
                "start": item["start"],
                "end": item["end"],
                "kind": kind,
                "cancelled": cancelled,
                "building": detail.get("building") or "",
                "room": detail.get("room") or "",
                "dateLabel": detail.get("dateLabel") or "",
                "startLabel": detail.get("startLabel") or "",
                "endLabel": detail.get("endLabel") or "",
                "agenda": agenda,
                "officialUrl": detail.get("officialUrl")
                or f"{BASE}/house/schedule/eventDetails.aspx?event={item['id']}&et={item['et']}",
                "feeds": item["chambers"],
            }
        )
    # The calendar service only returns a short window, so keep earlier meetings.
    kept_meetings = {item["id"]: item for item in previous["meetings"]}
    kept_meetings.update({item["id"]: item for item in meetings})
    meetings = sorted(kept_meetings.values(), key=lambda item: item["start"])

    # Merge sessions. Bill ids start with the year, so they never collide.
    if not bills:
        raise SystemExit("The dump held no bills, so nothing was written. Try again later.")
    new_years = {bill["year"] for bill in bills}

    def kept_year(key: str) -> bool:
        return int(key.split("-", 1)[0]) not in new_years

    bills = [bill for bill in previous["bills"] if bill["year"] not in new_years] + bills
    resolve_text_ids(bills, {bill["id"]: bill for bill in previous["bills"]})
    for key, rows in previous["dockets"].items():
        if kept_year(key):
            dockets[key] = rows
    hearings = [item for item in previous["hearings"] if kept_year(item["billId"])] + hearings
    hearings.sort(key=lambda item: item["at"] or "0000")
    print(
        "years replaced:",
        sorted(new_years),
        "| years kept:",
        sorted({bill["year"] for bill in bills} - new_years),
    )

    member_bills: dict[str, list[dict]] = defaultdict(list)
    for bill in bills:
        for sponsor in bill["sponsors"]:
            if not sponsor["id"]:
                continue
            member_bills[sponsor["id"]].append(
                {"billId": bill["id"], "prime": sponsor["prime"], "number": bill["number"]}
            )
    members = []
    for member in members_by_id.values():
        linked = member_bills.get(member["id"], [])
        members.append({**member, "bills": linked, "billCount": len(linked)})
    # Someone who left still has bills on the record. Keep them, marked former,
    # so the sponsor links on those bills keep working. Drop one with no bills.
    for old in previous["members"]:
        if old["id"] in members_by_id:
            continue
        linked = member_bills.get(old["id"], [])
        if not linked:
            continue
        details = {key: value for key, value in old.items() if key not in {"bills", "billCount", "former"}}
        members.append({**details, "former": True, "bills": linked, "billCount": len(linked)})
    members.sort(key=lambda item: (item["chamber"], item["last"], item["name"]))

    meta = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "billCount": len(bills),
        "titledBillCount": sum(1 for bill in bills if bill["titled"]),
        "docketCount": sum(len(rows) for rows in dockets.values()),
        "hearingCount": len(hearings),
        "meetingCount": len(meetings),
        "memberCount": len(members),
        "sources": [
            f"{BASE}/dynamicdatadump/",
            f"{BASE}/house/schedule/dailyschedule.aspx",
            f"{BASE}/senate/schedule/dailyschedule.aspx",
        ],
    }

    def write(name: str, payload: object) -> None:
        path = OUT / name
        path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
        print(f"wrote {path.relative_to(ROOT)} {path.stat().st_size // 1024} KB")

    write("bills.json", bills)
    write("dockets.json", dockets)
    write("hearings.json", hearings)
    write("meetings.json", meetings)
    write("members.json", members)
    old_lookups = previous["lookups"]
    write(
        "lookups.json",
        {
            "subjects": sorted(
                union_by_code(
                    old_lookups.get("subjects", []),
                    [{"code": code, "name": name} for code, name in subjects.items() if len(code) == 3 or code.isalpha()],
                ),
                key=lambda item: item["name"],
            ),
            "committees": sorted(
                union_by_code(
                    old_lookups.get("committees", []),
                    [{"code": code, "name": name} for code, name in committees.items()],
                ),
                key=lambda item: item["name"],
            ),
            "general": sorted(
                union_by_code(
                    old_lookups.get("general", []),
                    [{"code": code, "name": name} for code, name in general.items() if len(code) == 2],
                ),
                key=lambda item: item["code"],
            ),
            "topics": [name for name, _rule in TOPICS],
        },
    )
    # subject lookup above may duplicate because lookup() stored stripped keys.
    # Rebuild subjects cleanly.
    subject_rows = []
    seen_codes = set()
    for row in dump("SubjectCodes.txt"):
        parts = row.split("|")
        if len(parts) < 3:
            continue
        code = parts[1].strip()
        name = parts[2].strip()
        if not code or code in seen_codes:
            continue
        seen_codes.add(code)
        subject_rows.append({"code": code, "name": name})
    subject_rows.sort(key=lambda item: item["name"])
    lookups = json.loads((OUT / "lookups.json").read_text(encoding="utf-8"))
    lookups["subjects"] = sorted(
        union_by_code(old_lookups.get("subjects", []), subject_rows),
        key=lambda item: item["name"],
    )
    write("lookups.json", lookups)
    write("meta.json", meta)
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
