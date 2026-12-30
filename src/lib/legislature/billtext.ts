/** Where a bill's text lives on gc.nh.gov, and whether it has been amended. */

const TEXT_BASE = "https://gc.nh.gov/bill_status/legacy/bs2016/billText.aspx";

/**
 * The id gc.nh.gov uses for a bill's text. For 2025 and 2026 it is the LSR
 * number and the year run together, with no padding. From 2027 it cannot be
 * worked out, so the refresh reads it off the bill's status page and stores it.
 */
export function textId(bill: { year: number; lsr: string; textId?: string }): string {
  if (bill.textId) return bill.textId;
  if (bill.year <= 2026 && /^\d+$/.test(bill.lsr)) return `${Number(bill.lsr)}${bill.year}`;
  return "";
}

/** The PDF of the bill. The General Court serves its newest version, not the one as introduced. */
export function billPdfUrl(bill: { year: number; lsr: string; textId?: string }): string {
  const id = textId(bill);
  return id ? `${TEXT_BASE}?id=${id}&sy=${bill.year}&txtFormat=pdf` : "";
}

/**
 * Whether a chamber has adopted an amendment, so the PDF is the amended text.
 * A committee report that only recommends an amendment does not count, and
 * neither does one that failed (AF) or one a chamber would not concur in.
 */
export function wasAmended(docket: { text: string }[]): boolean {
  return docket.some(({ text }) => {
    if (/Enrolled Bill Amendment/i.test(text)) return true;
    if (/(?<!Non-)Concurs with (House|Senate) Amendment/i.test(text)) return true;
    return /Amendments?\b/i.test(text) && /\b(AA|MA)\b/.test(text) && !/\bAF\b/.test(text);
  });
}
