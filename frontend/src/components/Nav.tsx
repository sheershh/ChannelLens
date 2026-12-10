"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { useHealth } from "@/lib/useHealth";

const LINKS = [
  { href: "/", label: "Search" },
  { href: "/compare", label: "Compare" },
  { href: "/watchlist", label: "Watchlist" },
];

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-[1.05rem] font-bold tracking-tight text-ink">
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
        <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
        <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="m9 8 3.6 2.5L9 13z" fill="var(--color-tally)" />
      </svg>
      <span className="wide">ChannelLens</span>
    </span>
  );
}

const shell = "sticky top-0 z-20 border-b border-rule bg-panel/95 backdrop-blur";

/** Static header shown in the prerendered shell until the client nav (which reads the URL) loads. */
export function NavFallback() {
  return (
    <header className={shell}>
      <nav className="mx-auto flex h-14 max-w-6xl items-center px-4 sm:px-6">
        <Link href="/" aria-label="ChannelLens home">
          <Logo />
        </Link>
      </nav>
    </header>
  );
}

export default function Nav() {
  const { user, ready, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const health = useHealth();

  const links = (
    <ul className="flex gap-1 text-sm">
      {LINKS.map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`block rounded-md px-3 py-1.5 font-medium transition-colors ${
                active ? "bg-cobalt-soft text-cobalt-deep" : "text-graphite hover:text-ink"
              }`}
            >
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <header className={shell}>
      {health?.demo && (
        <div className="bg-ochre px-4 py-1.5 text-center text-xs font-medium text-white">
          Demo mode: the channels here are fictional and no YouTube API calls are made.
        </div>
      )}
      <nav className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-14 items-center gap-6">
          <Link href="/" aria-label="ChannelLens home" className="shrink-0">
            <Logo />
          </Link>
          <div className="hidden sm:block">{links}</div>
          <div className="ml-auto flex items-center gap-2 text-sm">
            {!ready ? null : user ? (
              <>
                <span className="hidden max-w-48 truncate text-graphite md:inline">{user.email}</span>
                <button
                  className="btn btn-ghost min-h-9 py-1"
                  onClick={async () => {
                    await logout();
                    router.push("/");
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="whitespace-nowrap px-2 py-1.5 font-medium text-graphite hover:text-ink">
                  Sign in
                </Link>
                <Link href="/register" className="btn btn-primary min-h-9 whitespace-nowrap py-1">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="-mx-1 pb-2 sm:hidden">{links}</div>
      </nav>
    </header>
  );
}
