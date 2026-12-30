import { createServerFn } from "@tanstack/react-start";
import { asQuery } from "./query";
import { asYear } from "./years";
import type { AheadSearch, BillSearch, HearingSearch, TableSearch } from "./types";

function billSearch(input: unknown): BillSearch {
  const search = (input ?? {}) as Partial<BillSearch>;
  const chamber = search.chamber === "H" || search.chamber === "S" ? search.chamber : "";
  const page = Number(search.page);
  const year = asYear(search.year);
  const moving = search.moving === "all" ? "all" : "moving";
  return {
    q: asQuery(search.q, 200),
    topic: typeof search.topic === "string" ? search.topic.slice(0, 80) : "",
    chamber,
    status: typeof search.status === "string" ? search.status.slice(0, 8) : "",
    year,
    committee: typeof search.committee === "string" ? search.committee.slice(0, 12) : "",
    moving,
    sort: search.sort === "number" ? "number" : "recent",
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
  };
}

function hearingSearch(input: unknown): HearingSearch {
  const search = (input ?? {}) as Partial<HearingSearch>;
  const page = Number(search.page);
  const kind = search.kind === "hearing" || search.kind === "executive" || search.kind === "work" ? search.kind : "";
  return {
    q: asQuery(search.q, 200),
    topic: typeof search.topic === "string" ? search.topic.slice(0, 80) : "",
    kind,
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
  };
}

export const loadMeta = createServerFn({ method: "GET" }).handler(async () => {
  const { getMeta } = await import("./store.server");
  return getMeta();
});

export const loadHome = createServerFn({ method: "GET" }).handler(async () => {
  const { getHome } = await import("./store.server");
  return getHome();
});

export const loadBills = createServerFn({ method: "GET" })
  .validator(billSearch)
  .handler(async ({ data }) => {
    const { searchBills } = await import("./store.server");
    return searchBills(data);
  });

export const loadBill = createServerFn({ method: "GET" })
  .validator((id: string) => id)
  .handler(async ({ data }) => {
    const { getBill } = await import("./store.server");
    return getBill(data);
  });

export const loadSchedule = createServerFn({ method: "GET" }).handler(async () => {
  const { getSchedule } = await import("./store.server");
  return getSchedule();
});

export const loadHearings = createServerFn({ method: "GET" })
  .validator(hearingSearch)
  .handler(async ({ data }) => {
    const { searchHearings } = await import("./store.server");
    return searchHearings(data);
  });

export const loadUpcoming = createServerFn({ method: "GET" }).handler(async () => {
  const { getUpcoming } = await import("./store.server");
  return getUpcoming();
});

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function aheadSearch(input: unknown): AheadSearch {
  const search = (input ?? {}) as Partial<Record<keyof AheadSearch, unknown>>;
  const day = (value: unknown) => (typeof value === "string" && ISO_DAY.test(value) ? value : "");
  return {
    from: day(search.from),
    to: day(search.to),
    chamber: search.chamber === "H" || search.chamber === "S" ? search.chamber : "",
    member: typeof search.member === "string" || typeof search.member === "number" ? String(search.member).replace(/\D/g, "").slice(0, 8) : "",
  };
}

export const loadAhead = createServerFn({ method: "GET" })
  .validator(aheadSearch)
  .handler(async ({ data }) => {
    const { getAhead } = await import("./store.server");
    return getAhead(data);
  });

export function tableSearch(input: unknown): TableSearch {
  const search = (input ?? {}) as Partial<Record<keyof TableSearch, unknown>>;
  return {
    q: asQuery(search.q, 200),
    chamber: search.chamber === "H" || search.chamber === "S" ? search.chamber : "",
    year: asYear(search.year),
    moving: search.moving === "all" ? "all" : "moving",
  };
}

export const loadBillsTable = createServerFn({ method: "GET" })
  .validator(tableSearch)
  .handler(async ({ data }) => {
    const { getBillsTable } = await import("./store.server");
    return getBillsTable(data);
  });

export const loadWeek =createServerFn({ method: "GET" }).handler(async () => {
  const { getWeek } = await import("./store.server");
  return getWeek();
});

export const loadMembers = createServerFn({ method: "GET" })
  .validator((input: unknown) => {
    const search = (input ?? {}) as { q?: unknown; chamber?: unknown; county?: unknown; page?: unknown };
    const page = Number(search.page);
    return {
      q: asQuery(search.q, 120),
      chamber: search.chamber === "H" || search.chamber === "S" ? search.chamber : "",
      county: typeof search.county === "string" ? search.county.slice(0, 40) : "",
      page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
    };
  })
  .handler(async ({ data }) => {
    const { searchMembers } = await import("./store.server");
    return searchMembers(data);
  });

export const loadMember = createServerFn({ method: "GET" })
  .validator((id: string) => id)
  .handler(async ({ data }) => {
    const { getMember } = await import("./store.server");
    return getMember(data);
  });
