import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { asYear, latestYear, matchesYear, yearOptions } from "./years.ts";

describe("asYear", () => {
  it("keeps all, a four digit year, and a typed number", () => {
    assert.equal(asYear("all"), "all");
    assert.equal(asYear("2027"), "2027");
    assert.equal(asYear(2025), "2025");
  });

  it("turns anything else into blank, which means the newest year", () => {
    assert.equal(asYear(""), "");
    assert.equal(asYear(undefined), "");
    assert.equal(asYear("27"), "");
    assert.equal(asYear("20270"), "");
    assert.equal(asYear("both"), "");
  });
});

describe("matchesYear", () => {
  it("reads blank as the newest year on the record", () => {
    assert.equal(matchesYear("", 2027, 2027), true);
    assert.equal(matchesYear("", 2026, 2027), false);
  });

  it("matches one named year, or every year", () => {
    assert.equal(matchesYear("2025", 2025, 2027), true);
    assert.equal(matchesYear("2025", 2026, 2027), false);
    assert.equal(matchesYear("all", 2025, 2027), true);
  });
});

describe("latestYear and yearOptions", () => {
  const bills = [
    { year: 2025, titled: false },
    { year: 2025, titled: false },
    { year: 2026, titled: true },
    { year: 2027, titled: true },
  ];

  it("finds the newest year", () => {
    assert.equal(latestYear(bills.map((bill) => bill.year)), 2027);
  });

  it("lists years newest first and says which have no titles", () => {
    assert.deepEqual(yearOptions(bills), [
      { year: "2027", label: "2027, with titles" },
      { year: "2026", label: "2026, with titles" },
      { year: "2025", label: "2025, docket only" },
    ]);
  });
});
