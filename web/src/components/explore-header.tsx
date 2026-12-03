"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { SiteLogo } from "@/components/site-logo";
import { restaurantRegionPath, restaurantRegions } from "@/data/restaurants";
import { cn } from "@/lib/utils";

const destinations = [
  { id: "food", label: "음식", href: "/" },
  { id: "restaurants", label: "음식점", href: restaurantRegionPath() },
] as const;
type Section = (typeof destinations)[number]["id"];
type Position = { href: string; top: number };

const positions: Partial<Record<Section, Position>> = {};
let pending: Position | undefined;
const storageKey = (section: Section) => `tf:explore:${section}`;
const currentHref = () => window.location.pathname + window.location.search;

function isListPath(section: Section, pathname: string) {
  const path = pathname.replace(/\/$/, "") || "/";
  return section === "food"
    ? path === "/"
    : path === restaurantRegionPath() || restaurantRegions.some(({ id }) => restaurantRegionPath(id) === path);
}

function readPosition(section: Section): Position | undefined {
  if (positions[section]) return positions[section];
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey(section)) ?? "null");
    if (saved && typeof saved.href === "string" && Number.isFinite(saved.top) && saved.top >= 0) {
      const url = new URL(saved.href, window.location.origin);
      if (url.origin === window.location.origin && isListPath(section, url.pathname)) {
        return { href: url.pathname + url.search, top: saved.top };
      }
    }
  } catch { /* 저장을 읽을 수 없으면 기본 목록으로 이동한다. */ }
}

export function useExploreListPosition(section: Section, ready: boolean) {
  const pathname = usePathname();
  useEffect(() => {
    if (!ready) return;
    const save = () => {
      if (!isListPath(section, window.location.pathname)) return;
      const position = { href: currentHref(), top: Math.max(0, window.scrollY) };
      positions[section] = position;
      try {
        sessionStorage.setItem(storageKey(section), JSON.stringify(position));
      } catch { /* 같은 탭의 이동에는 메모리 값을 사용할 수 있다. */ }
    };
    const onLink = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (link instanceof HTMLAnchorElement && link.origin === window.location.origin &&
          !link.target && !link.hasAttribute("download") && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey &&
          (link.pathname + link.search !== currentHref() || link.closest('nav[aria-label="서비스 탐색"]'))) {
        save();
      }
    };
    document.addEventListener("click", onLink, true);
    window.addEventListener("pagehide", save);
    return () => {
      document.removeEventListener("click", onLink, true);
      window.removeEventListener("pagehide", save);
    };
  }, [section, ready]);

  useLayoutEffect(() => {
    if (!ready || !pending || currentHref() !== pending.href) return;
    const { top } = pending;
    pending = undefined;
    window.scrollTo({ top, behavior: "instant" });
  }, [pathname, ready]);
}

export function ExploreListLink({ section, href, className, current, children }: {
  section: Section;
  href: string;
  className: string;
  current?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <Link
      href={href}
      aria-current={current || undefined}
      className={className}
      onNavigate={(event) => {
        const target = readPosition(section);
        if (!target) {
          pending = undefined;
          return;
        }
        event.preventDefault();
        if (target.href === currentHref()) {
          pending = undefined;
          return;
        }
        pending = target;
        router.push(target.href, { scroll: false });
      }}
    >
      {children}
    </Link>
  );
}

export function ExploreHeader({ active, search, actions, onHome }: {
  active: Section;
  search?: ReactNode;
  actions?: ReactNode;
  onHome?: () => void;
}) {
  const pathname = usePathname();
  return (
    <header className={cn("explore-site-header z-30 border-b bg-card", isListPath(active, pathname) && "sticky top-0")}>
      <div className="flex h-[calc(var(--explore-header-height)-1px)] items-center gap-1 px-[var(--hero-gutter)] md:gap-4">
        <Link href="/" onClick={onHome} className="flex min-h-11 shrink-0 items-center [&>img]:w-24 max-[360px]:[&>img]:w-20 md:[&>img]:w-[7.5rem]">
          <SiteLogo />
        </Link>
        <nav aria-label="서비스 탐색" className="flex shrink-0 gap-1 md:gap-3">
          {destinations.map(({ id, label, href }) => (
            <ExploreListLink
              key={id}
              section={id}
              current={active === id}
              href={href}
              className={cn(
                "inline-flex min-h-11 min-w-11 items-center justify-center border-b-2 px-1 text-sm font-bold whitespace-nowrap",
                active === id ? "border-accent text-key" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </ExploreListLink>
          ))}
        </nav>
        {(search || actions) && (
          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-1 md:gap-3">
            {search}
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
