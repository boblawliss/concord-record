export function asQuery(value: unknown, max: number): string {
  const text = typeof value === "string" ? value : typeof value === "number" && Number.isFinite(value) ? String(value) : "";
  return text.slice(0, max);
}

// A blank year is the default: the newest session year on the record.
const SEARCH_DEFAULTS: Record<string, string> = {
  moving: "moving",
  sort: "recent",
  page: "1",
};

export function omitSearchValue(key: string, value: unknown): boolean {
  if (value == null || value === "") return true;
  return SEARCH_DEFAULTS[key] === String(value);
}

export function parseSearch(searchStr: string): Record<string, unknown> {
  const params = new URLSearchParams(searchStr.startsWith("?") ? searchStr.slice(1) : searchStr);
  const search: Record<string, unknown> = {};
  for (const [key, value] of params) search[key] = unquote(value);
  return search;
}

export function stringifySearch(search: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(search)) {
    if (omitSearchValue(key, value)) continue;
    params.set(key, String(value));
  }
  const rendered = params.toString();
  return rendered ? `?${rendered}` : "";
}

export function searchAction(form: HTMLFormElement): string {
  const params = new URLSearchParams();
  for (const [key, value] of new FormData(form)) {
    if (typeof value === "string" && !omitSearchValue(key, value)) params.set(key, value);
  }
  const action = form.getAttribute("action") || "";
  const rendered = params.toString();
  return rendered ? `${action}?${rendered}` : action;
}

function unquote(value: string): string {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    try {
      const parsed = JSON.parse(value);
      if (typeof parsed === "string" || typeof parsed === "number") return String(parsed);
    } catch {
      return value;
    }
  }
  return value;
}
