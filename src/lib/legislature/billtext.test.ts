import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { billPdfUrl, textId, wasAmended } from "./billtext.ts";

describe("textId and billPdfUrl", () => {
  it("joins the LSR number and the year for 2025 and 2026", () => {
    assert.equal(textId({ year: 2026, lsr: "0048" }), "482026");
    assert.equal(textId({ year: 2025, lsr: "0537" }), "5372025");
    assert.equal(billPdfUrl({ year: 2026, lsr: "0048" }), "https://gc.nh.gov/bill_status/legacy/bs2016/billText.aspx?id=482026&sy=2026&txtFormat=pdf");
  });

  it("uses the stored id from 2027, and gives no link when there is none", () => {
    assert.equal(textId({ year: 2027, lsr: "0508", textId: "520" }), "520");
    assert.match(billPdfUrl({ year: 2027, lsr: "0508", textId: "520" }), /id=520&sy=2027/);
    assert.equal(billPdfUrl({ year: 2027, lsr: "0508" }), "");
  });
});

describe("wasAmended", () => {
  const line = (text: string) => [{ text }];

  it("counts an adopted amendment", () => {
    assert.equal(wasAmended(line("Amendment # 2025-3095h: AA VV 01/07/2026 HJ 1 P. 98")), true);
    assert.equal(wasAmended(line("Ought to Pass with Amendment 2025-3095h: MA RC 192-158 01/07/2026 HJ 1 P. 99")), true);
    assert.equal(wasAmended(line("Committee Amendment # 2026-1734s, AA, VV; 05/07/2026; SJ 11")), true);
    assert.equal(wasAmended(line("House Concurs with Senate Amendment 2026-1734s")), true);
    assert.equal(wasAmended(line("Enrolled Bill Amendment 2026-2000e Adopted, VV")), true);
  });

  it("does not count a recommendation, a failed amendment, or a refusal to concur", () => {
    assert.equal(wasAmended(line("Majority Committee Report: Ought to Pass with Amendment # 2025-3095h (NT) 11/13/2025 (Vote 10-8; RC) HC 51 P. 22")), false);
    assert.equal(wasAmended(line("Amendment # 2025-1111h: AF RC 100-200 01/07/2026 HJ 1 P. 98")), false);
    assert.equal(wasAmended(line("House Non-Concurs with Senate Amendment 2026-1734s and Requests CofC")), false);
    assert.equal(wasAmended(line("Introduced 01/08/2025 and referred to Education Funding HJ 2 P. 6")), false);
  });
});
