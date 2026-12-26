import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Home, Video, Dumbbell, LineChart, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { version } from "../../package.json";

const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/review", label: "Review", icon: Video },
  { href: "/drills", label: "Drills", icon: Dumbbell },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" data-testid="link-logo">
      <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden>
        <rect width="40" height="40" rx="11" fill="hsl(var(--primary))" />
        <circle cx="20" cy="20" r="11" fill="hsl(var(--accent))" stroke="hsl(var(--foreground))" strokeWidth="1.6" />
        <path d="M9 20h22M20 9v22M13 12c4 4 4 12 0 16M27 12c-4 4-4 12 0 16" fill="none" stroke="hsl(var(--foreground))" strokeWidth="1.6" />
      </svg>
      <span className="font-display text-xl font-extrabold">Hoops Coach</span>
    </Link>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const active = (h: string) => (h === "/" ? loc === "/" : loc.startsWith(h));
  return (
    <div className="min-h-[100dvh] md:flex">
      <aside className="hidden md:flex md:w-60 lg:w-64 shrink-0 flex-col gap-8 border-r border-sidebar-border bg-sidebar p-6 sticky top-0 h-[100dvh]">
        <Logo />
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} data-testid={`link-nav-${n.label.toLowerCase()}`}
              className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition-colors",
                active(n.href) ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground")}>
              <n.icon className="h-4.5 w-4.5" /> {n.label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto text-xs leading-relaxed text-muted-foreground">
          History lives only on this device. Footage is never kept after a review.
        </p>
      </aside>
      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between bg-background/85 backdrop-blur px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3">
          <Logo />
        </header>
        <main key={loc} className="rise mx-auto w-full max-w-4xl px-5 pb-8 pt-2 md:px-10 md:pt-10">{children}</main>
        <footer className="mt-auto pb-[calc(6rem+env(safe-area-inset-bottom))] text-center text-xs text-muted-foreground md:pb-4">
          Version {version}
        </footer>
      </div>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur pb-safe">
        <div className="grid grid-cols-5">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} data-testid={`tab-${n.label.toLowerCase()}`}
              className={cn("flex flex-col items-center gap-1 pt-2.5 text-[11px] font-semibold transition-colors", active(n.href) ? "text-primary" : "text-muted-foreground")}>
              <span className={cn("grid h-8 w-12 place-items-center rounded-full transition-all", active(n.href) && "bg-accent text-foreground")}>
                <n.icon className="h-5 w-5" />
              </span>
              {n.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

export function PageTitle({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div className="mb-7">
      <p className="font-mono-x text-xs uppercase tracking-widest text-primary">{eyebrow}</p>
      <h1 className="font-display mt-1 text-4xl font-extrabold md:text-5xl">{title}</h1>
      {sub && <p className="mt-2 max-w-xl text-muted-foreground">{sub}</p>}
    </div>
  );
}
