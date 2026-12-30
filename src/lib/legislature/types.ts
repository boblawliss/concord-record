export type Sponsor = {
  id: string;
  name: string;
  party: string;
  prime: boolean;
  seq: number;
};

export type Bill = {
  id: string;
  year: number;
  lsr: string;
  lsrNo: string;
  number: string;
  numberKey: string;
  title: string;
  origin: string;
  subject: string;
  subjectName: string;
  chapter: string;
  houseCommittee: string;
  senateCommittee: string;
  currentCommittee: string;
  houseStatus: string;
  senateStatus: string;
  generalStatus: string;
  generalCode: string;
  nextHearing: string;
  nextPlace: string;
  sponsors: Sponsor[];
  topics: string[];
  lastAction: string;
  titled: boolean;
  officialUrl: string;
  /** gc.nh.gov's id for the bill text. Blank for 2025 and 2026, where it is worked out. */
  textId?: string;
};

export type DocketEntry = { at: string; body: string; text: string };

export type Hearing = {
  billId: string;
  at: string;
  kind: string;
  place: string;
  detail: string;
  source: string;
};

export type AgendaItem = {
  time: string;
  number: string;
  title: string;
  billId: string;
};

export type Meeting = {
  id: string;
  et: string;
  title: string;
  start: string;
  end: string;
  kind: string;
  cancelled: boolean;
  building: string;
  room: string;
  dateLabel: string;
  startLabel: string;
  endLabel: string;
  agenda: AgendaItem[];
  officialUrl: string;
  feeds: string[];
};

export type Member = {
  id: string;
  name: string;
  last: string;
  chamber: string;
  party: string;
  county: string;
  district: string;
  city: string;
  email: string;
  /** Left the General Court, but still sponsored a bill on the record. */
  former?: boolean;
  bills: { billId: string; prime: boolean; number: string }[];
  billCount: number;
};

export type Lookups = {
  subjects: { code: string; name: string }[];
  committees: { code: string; name: string }[];
  general: { code: string; name: string }[];
  topics: string[];
};

export type Meta = {
  generatedAt: string;
  billCount: number;
  titledBillCount: number;
  docketCount: number;
  hearingCount: number;
  meetingCount: number;
  memberCount: number;
  sources: string[];
};

export type BillSearch = {
  q: string;
  topic: string;
  chamber: string;
  status: string;
  year: string;
  committee: string;
  moving: string;
  sort: "recent" | "number";
  page: number;
};

export type TableSearch = {
  q: string;
  chamber: "" | "H" | "S";
  year: string;
  moving: "moving" | "all";
};

export type AheadSearch = {
  /** First day of the range, YYYY-MM-DD in Concord time. Blank means today. */
  from: string;
  /** Last day of the range. Blank means six days after `from`. */
  to: string;
  chamber: "" | "H" | "S";
  /** A member id: only bills that person sponsored or co-sponsored. */
  member: string;
};

export type HearingSearch = {
  q: string;
  topic: string;
  kind: string;
  page: number;
};
