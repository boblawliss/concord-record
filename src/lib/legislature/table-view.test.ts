import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clickSort, describeTableSort, shortTitle, sortTable, sponsorText } from "./table-view.ts";

describe("shortTitle", () => {
  it("keeps a short title and cuts a long one at 75 characters", () => {
    assert.equal(shortTitle("relative to school funding"), "relative to school funding");
    const long = "a".repeat(80);
    assert.equal(shortTitle(long), `${"a".repeat(75)}…`);
    assert.equal(shortTitle("a".repeat(75)), "a".repeat(75));
  });

  it("collapses stray whitespace first", () => {
    assert.equal(shortTitle("  relative   to\n taxes "), "relative to taxes");
  });
});

describe("sponsorText", () => {
  it("says who sponsored the bill", () => {
    assert.equal(sponsorText("R"), "Republicans only");
    assert.equal(sponsorText("D"), "Democrats only");
    assert.equal(sponsorText("both"), "Both parties");
    assert.equal(sponsorText(""), "Party not listed");
  });
});

describe("sortTable", () => {
  const rows = [
    { number: "SB 3", nextAt: "", side: "D" },
    { number: "HB 112", nextAt: "2027-01-20T10:00", side: "R" },
    { number: "HB 9", nextAt: "2027-01-12T09:00", side: "both" },
    { number: "HB 20", nextAt: "", side: "R" },
  ];

  it("puts HB 9 before HB 112 by default", () => {
    assert.deepEqual(sortTable(rows, []).map((row) => row.number), ["HB 9", "HB 20", "HB 112", "SB 3"]);
  });

  it("sorts by next hearing and keeps bills with no hearing last in both directions", () => {
    assert.deepEqual(sortTable(rows, [{ key: "hearing", dir: 1 }]).map((row) => row.number), ["HB 9", "HB 112", "HB 20", "SB 3"]);
    assert.deepEqual(sortTable(rows, [{ key: "hearing", dir: -1 }]).map((row) => row.number), ["HB 112", "HB 9", "HB 20", "SB 3"]);
  });

  it("breaks a tie with the next rule", () => {
    const sorted = sortTable(rows, [{ key: "sponsors", dir: 1 }, { key: "bill", dir: -1 }]).map((row) => row.number);
    assert.deepEqual(sorted, ["HB 9", "SB 3", "HB 112", "HB 20"]);
  });
});

describe("clickSort and describeTableSort", () => {
  it("flips on a second click and stacks on another heading", () => {
    const one = clickSort([], "hearing");
    assert.deepEqual(one, [{ key: "hearing", dir: 1 }]);
    assert.deepEqual(clickSort(one, "hearing"), [{ key: "hearing", dir: -1 }]);
    assert.deepEqual(clickSort(one, "sponsors"), [{ key: "sponsors", dir: 1 }, { key: "hearing", dir: 1 }]);
  });

  it("says the order in a sentence", () => {
    assert.equal(describeTableSort([]), "Bill number (low to high).");
    assert.equal(describeTableSort([{ key: "hearing", dir: -1 }]), "Next hearing (latest first), then bill number (low to high).");
  });
});
