import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { formatRead } from "@/lib/legislature/format";

const LINKS = [
  { to: "/week", label: "This week" },
  { to: "/ahead", label: "Week ahead" },
  { to: "/upcoming", label: "Speak" },
  { to: "/bills", label: "Bills", sub: [{ to: "/bills/table", label: "Table-View" }] },
  { to: "/hearings", label: "Past hearings" },
  { to: "/members", label: "Legislators" },
] as const;

const navClass = (active: boolean) =>
  active
    ? "inline-flex h-11 items-center rounded-lg bg-accent px-3 text-sm font-medium whitespace-nowrap text-accent-fg"
    : "inline-flex h-11 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap text-ink hover:bg-chip";

/** A menu item with a submenu: opens on hover, focus, or the arrow button. */
function NavWithSub({ link, pathname }: { link: { to: "/bills"; label: string; sub: readonly { to: "/bills/table"; label: string }[] }; pathname: string }) {
  const [open, setOpen] = useState(false);
  const onTable = pathname.startsWith("/bills/table");
  const onBills = pathname === "/bills" || (pathname.startsWith("/bills/") && !onTable);
  return (
    <div
      className="relative flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <Link
        to={link.to}
        search={{ q: "", topic: "", chamber: "", status: "", year: "", committee: "", moving: "moving", sort: "recent", page: 1 }}
        aria-current={onBills ? "page" : undefined}
        className={`${navClass(onBills || onTable)} rounded-r-none pr-1`} onClick={() => setOpen(false)}>
        {link.label}
      </Link>
      <button
        type="button"
        aria-label={`${link.label} submenu`}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
        className={`${navClass(onBills || onTable)} rounded-l-none px-2`}
      >
        <span aria-hidden="true" className="text-xs">
          ▾
        </span>
      </button>
      {open ? (
        <ul className="absolute left-0 top-full z-20 min-w-40 rounded-xl border border-line bg-raised p-1 shadow-lg">
          {link.sub.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                aria-current={onTable ? "page" : undefined}
                onClick={() => setOpen(false)}
                className="flex h-10 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap text-ink hover:bg-chip"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function SideMark({ side, large = false }: { side: string; large?: boolean }) {
  if (side !== "R" && side !== "D" && side !== "both" && side !== "I") return null;
  const label = side === "both" ? "Both" : side;
  const tone =
    side === "R" ? "border border-gop bg-gop/30 text-gop" : side === "D" ? "border border-dem bg-dem/30 text-dem" : side === "both" ? "border border-mix bg-mix/30 text-mix" : "border border-line bg-ink/8 text-ink";
  const name = side === "R" ? "Republican" : side === "D" ? "Democrat" : side === "both" ? "Sponsors from both parties" : "Independent";
  const size = large ? "px-2.5 py-1 text-lg" : "px-1.5 text-xs leading-5";
  return (
    <span className={`inline-flex items-center rounded-md font-medium ${size} ${tone}`}>
      {label}
      <span className="sr-only">, {name}</span>
    </span>
  );
}

export function lifeClass(life: string): string {
  if (life === "Became law") return "text-law";
  if (life === "Ended") return "text-ended";
  return "";
}

export function CopyLink() {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      className="text-sm font-medium text-accent"
      onClick={() => {
        void navigator.clipboard.writeText(window.location.href).then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        });
      }}
    >
      <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
    </button>
  );
}

export function Shell({
  generatedAt,
  children,
}: {
  generatedAt: string;
  children: React.ReactNode;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-20 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-fg"
      >
        Skip to content
      </a>
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-4 min-[840px]:flex-row min-[840px]:items-end min-[840px]:justify-between">
          <Link to="/" className="block shrink-0">
            <p className="text-sm font-medium tracking-wide text-muted">The Unofficial NH General Court</p>
            <p className="font-serif text-2xl font-medium tracking-tight whitespace-nowrap text-ink hover:text-accent">
              Concord Record
            </p>
          </Link>
          <nav className="flex flex-wrap gap-x-1 min-[840px]:flex-nowrap min-[840px]:justify-end" aria-label="Primary">
            {LINKS.map((link) => {
              if ("sub" in link) return <NavWithSub key={link.to} link={link} pathname={pathname} />;
              const active = pathname === link.to || pathname.startsWith(`${link.to}/`);
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={active ? "page" : undefined}
                  className={
                    active
                      ? "inline-flex h-11 items-center rounded-lg bg-accent px-3 text-sm font-medium whitespace-nowrap text-accent-fg"
                      : "inline-flex h-11 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap text-ink hover:bg-chip"
                  }
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {children}
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-muted sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p>Public legislative data, rearranged. Not an official General Court site.</p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              <Offsite href="https://gc.nh.gov" className="font-medium text-accent">
                General Court
              </Offsite>
              <Link to="/schedule" className="font-medium text-accent">
                Boards and commissions
              </Link>
            </p>
          </div>
          <p>Record read {formatRead(generatedAt)}.</p>
        </div>
      </footer>
    </div>
  );
}

export function PageIntro({
  kicker,
  title,
  lede,
}: {
  kicker?: string;
  title: string;
  lede: string;
}) {
  return (
    <header className="mb-8 max-w-3xl">
      {kicker ? <p className="mb-2 text-sm font-medium text-muted">{kicker}</p> : null}
      <h1 className="font-serif text-4xl font-medium tracking-tight text-ink">{title}</h1>
      <p className="mt-3 text-lg text-muted">{lede}</p>
    </header>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-ink">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

export const sectionClass = "font-serif text-2xl font-medium tracking-tight";
export const chipClass = "rounded-md bg-chip px-2 py-1 text-xs font-medium text-ink";
export const buttonClass =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 font-medium text-accent-fg";
export const pageLinkClass = "inline-flex h-11 items-center rounded-lg border border-line bg-raised px-3 font-medium";
export const pageNextClass = "inline-flex h-11 items-center rounded-lg bg-accent px-3 font-medium text-accent-fg";

export const controlClass =
  "h-11 w-full rounded-lg border border-line bg-raised px-3 text-base text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function Pager({
  page,
  pages,
  total,
  unit = "records",
  note,
  aside,
  previous,
  next,
}: {
  page: number;
  pages: number;
  total: number;
  unit?: string;
  note?: string;
  aside?: React.ReactNode;
  previous?: React.ReactNode;
  next?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <p className="text-muted">
        {total.toLocaleString()} {unit}
        {note ? ` · ${note}` : ""}
        {pages > 1 ? ` · page ${page} of ${pages}` : ""}
      </p>
      {aside || pages > 1 ? (
        <div className="flex flex-nowrap items-center gap-2">
          {aside}
          {pages > 1 ? (
            <>
              {previous ?? (
                <span className="inline-flex h-11 items-center rounded-lg px-3 text-faint">
                  <PageWord direction="back">Previous</PageWord>
                </span>
              )}
              {next ?? (
                <span className="inline-flex h-11 items-center rounded-lg px-3 text-faint">
                  <PageWord direction="forward">Next</PageWord>
                </span>
              )}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function BillNumber({ number, className, label = true, labelClassName = "text-sm" }: { number: string; className?: string; label?: boolean; labelClassName?: string }) {
  const match = /^([A-Za-z]+)\s*(.*)$/.exec(number.trim());
  const kind = match ? BILL_KINDS[match[1].toUpperCase()] : undefined;
  if (!kind) return <span className={className}>{number}</span>;
  return (
    <span className={["inline-flex items-baseline gap-3", className].filter(Boolean).join(" ")}>
      <span>
        <span aria-hidden="true">{number}</span>
        <span className="sr-only">
          {kind.spoken} {match?.[2]}
        </span>
      </span>
      {label ? (
        <span aria-hidden="true" className={`font-sans font-normal text-muted ${labelClassName}`}>
          {kind.label}
        </span>
      ) : null}
    </span>
  );
}

export function ChamberWord({ number, className = "shrink-0 text-sm text-muted" }: { number: string; className?: string }) {
  const match = /^([A-Za-z]+)/.exec(number.trim());
  const label = match ? BILL_KINDS[match[1].toUpperCase()]?.label : "";
  if (!label) return null;
  return <span aria-hidden="true" className={className}>{label}</span>;
}

const BILL_KINDS: Record<string, { spoken: string; label: string }> = {
  HB: { spoken: "House bill", label: "House" },
  SB: { spoken: "Senate bill", label: "Senate" },
  HR: { spoken: "House resolution", label: "Resolution" },
  HCR: { spoken: "House concurrent resolution", label: "Resolution" },
  CACR: { spoken: "Constitutional amendment", label: "Amendment" },
};

function Mark({ children, className = "h-4 w-4" }: { children: React.ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`inline-block shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

export function SearchMark() {
  return (
    <Mark>
      <circle cx="7" cy="7" r="4.25" />
      <path d="M10.5 10.5 13.5 13.5" />
    </Mark>
  );
}

export function ExternalMark() {
  return (
    <Mark className="h-3.5 w-3.5">
      <path d="M6.5 3.5H3.75A1.25 1.25 0 0 0 2.5 4.75v7.5c0 .69.56 1.25 1.25 1.25h7.5c.69 0 1.25-.56 1.25-1.25V9.5" />
      <path d="M9 2.5h4.5V7" />
      <path d="M13.5 2.5 7.5 8.5" />
    </Mark>
  );
}

export function MailMark() {
  return (
    <Mark className="h-3.5 w-3.5">
      <rect x="2" y="3.5" width="12" height="9" rx="1.25" />
      <path d="m3 5 5 4 5-4" />
    </Mark>
  );
}

export function PageWord({ direction, children }: { direction: "back" | "forward"; children: React.ReactNode }) {
  const mark = (
    <Mark className="h-4 w-4">
      <path d={direction === "back" ? "M10 3.5 5.5 8 10 12.5" : "M6 3.5 10.5 8 6 12.5"} />
    </Mark>
  );
  return (
    <span className="inline-flex items-center gap-1">
      {direction === "back" ? mark : null}
      {children}
      {direction === "forward" ? mark : null}
    </span>
  );
}

export function Offsite({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return (
    <a href={href} className={["inline-flex items-center gap-1", className].filter(Boolean).join(" ")} target="_blank" rel="noreferrer">
      {children}
      <ExternalMark />
      <span className="sr-only"> (opens another site)</span>
    </a>
  );
}

export function MailLink({ email, className }: { email: string; className?: string }) {
  return (
    <a href={`mailto:${email}`} className={["inline-flex items-center gap-1.5", className].filter(Boolean).join(" ")}>
      <MailMark />
      {email}
    </a>
  );
}
