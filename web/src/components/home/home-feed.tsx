"use client";

import {
  ArrowUp,
  ChevronDown,
  Grid2X2,
  Grid3X3,
  Heart,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { ExploreHeader, useExploreListPosition } from "@/components/explore-header";
import Link from "next/link";
import { flushSync } from "react-dom";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AdSlot } from "@/components/ad-slot";
import { FoodCard } from "@/components/home/food-card";
import { HomeFeature } from "@/components/home/home-feature";
import { YearFilter } from "@/components/home/year-filter";
import { trendHistory } from "@/data/trend-history";
import { LikeCount } from "@/components/like-button";
import { categoryOptions, type Food, sortOptions, tagOptions } from "@/lib/foods";
import { cn } from "@/lib/utils";
import { LIKES_KEY, PANTRY_KEY, useStoredSet } from "@/lib/use-stored-set";
import { recentlyPublished } from "@/data/freshness";
import { pantryMatch } from "@/data/recipe-tools";
import { PantryFinder } from "@/components/home/pantry-finder";
import { track } from "@/lib/analytics";

type Sort = (typeof sortOptions)[number];
type Tab = "전체" | (typeof categoryOptions)[number] | "찜";
type Collection = "all" | "recent" | "trends" | "everyday";
const trendTabLabel = "유행 음식";
const headerHeight = () => document.querySelector(".explore-site-header")?.getBoundingClientRect().height ?? 0;

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function normalizeSearch(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
}

const collections: { value: Exclude<Collection, "everyday">; label: string }[] = [
  { value: "all", label: trendTabLabel },
  { value: "recent", label: "최근 발견" },
  { value: "trends", label: "유행 기록" },
];

function matchesCollection(food: Food, collection: Collection, today = "") {
  if (collection === "all") return true;
  if (collection === "recent") return recentlyPublished(food, today);
  if (collection === "trends") return !!food.history?.years.length || food.kind === "discovery";
  return !food.history?.years.length && (!food.kind || food.kind === "recipe");
}

function trendPeriod(food: Food) {
  return food.history?.latestPeriod ?? String(Math.max(0, ...(food.history?.years ?? [])));
}

function compareTrendPeriod(a: Food, b: Food) {
  const aPeriod = trendPeriod(a);
  const bPeriod = trendPeriod(b);
  return aPeriod === bPeriod ? a.rank - b.rank : aPeriod > bPeriod ? -1 : 1;
}

const everydayTab = "일상 레시피";
const gridColumnsKey = "tf:food-grid-columns";
const tabs: Tab[] = ["전체", ...categoryOptions.filter((category) => category !== "간식")];
const categoryTabs: (Tab | typeof everydayTab)[] = ["전체", everydayTab, ...tabs.slice(1), "찜"];

const chipClass =
  "motion-press min-h-11 shrink-0 rounded-md border border-transparent bg-muted px-4 text-sm font-medium whitespace-nowrap text-foreground hover:border-line-strong aria-pressed:bg-accent aria-pressed:font-bold aria-pressed:text-accent-foreground";

/** 주소의 필터를 보존해 뒤로가기·공유 때 같은 목록을 보여준다. */
function readUrl(years: number[]) {
  const p = new URLSearchParams(window.location.search);
  const cat = p.get("cat");
  const sort = p.get("sort");
  const tag = p.get("tag");
  const year = Number(p.get("year"));
  const view = p.get("collection");
  const collection: Collection = view === "everyday" ? view : collections.find(({ value }) => value === view)?.value ?? "all";
  return {
    collection,
    pantry: p.get("pantry") === "1",
    tab: ([...tabs, "찜"] as string[]).includes(cat ?? "") ? (cat as Tab) : "전체",
    sort: (sortOptions as readonly string[]).includes(sort ?? "") ? (sort as Sort) : "급상승순",
    tag: (tagOptions as readonly string[]).includes(tag ?? "") ? tag : null,
    q: p.get("q") ?? "",
    year: collection === "everyday" ? null : years.length ? (years.includes(year) ? year : null) : (Number.isInteger(year) && year >= 2010 && year <= 2025 ? year : null),
  };
}

function FoodSearch({ id, className, query, onQueryChange, onSearch }: {
  id: string;
  className: string;
  query: string;
  onQueryChange: (value: string) => void;
  onSearch: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <form
      role="search"
      className={cn("flex h-[46px] min-w-0 items-center rounded-lg border border-input bg-secondary/50 pl-2.5 focus-within:border-accent focus-within:bg-background md:pl-3", className)}
      onSubmit={(event) => {
        event.preventDefault();
        inputRef.current?.blur();
        onSearch();
      }}
    >
      <label htmlFor={id} className="sr-only">음식 이름이나 재료로 검색</label>
      <input
        ref={inputRef}
        id={id}
        type="search"
        enterKeyHint="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="음식 검색"
        className="min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {query && (
        <button
          type="button"
          aria-label="검색어 지우기"
          onClick={() => {
            onQueryChange("");
            inputRef.current?.focus();
          }}
          className="motion-press flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
      <button type="submit" aria-label="검색" className="motion-press flex size-11 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-secondary">
        <Search className="size-[18px]" aria-hidden />
      </button>
    </form>
  );
}

export function HomeFeed({ foods, today }: { foods: Food[]; today: string }) {
  const curated = foods.every((food) => food.editorial);
  const years = useMemo(() => [...new Set(foods.flatMap((food) => food.history?.years ?? []))].sort((a, b) => a - b), [foods]);
  const [year, setYear] = useState<number | null>(null);
  const [collection, setCollection] = useState<Collection>("all");
  const [tab, setTab] = useState<Tab>("전체");
  const [sort, setSort] = useState<Sort>("급상승순");
  const [tag, setTag] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [showTop, setShowTop] = useState(false);
  const [searchDocked, setSearchDocked] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [columns, setColumns] = useState<2 | 3>(2);
  const gridRef = useRef<HTMLOListElement>(null);
  const previousCardBounds = useRef<Map<HTMLElement, DOMRect> | null>(null);
  const GridIcon = columns === 2 ? Grid2X2 : Grid3X3;
  const likes = useStoredSet(LIKES_KEY);
  const pantry = useStoredSet(PANTRY_KEY);
  const need = useStoredSet("tf:need");
  const [pantryActive, setPantryActive] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const filterControlsRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  useExploreListPosition("food", ready);

  useEffect(() => {
    const controls = filterControlsRef.current;
    const list = listRef.current;
    if (!controls || !list) return;
    const updateScrollMargin = () => { list.style.scrollMarginTop = `${headerHeight() + controls.offsetHeight}px`; };
    updateScrollMargin();
    const observer = new ResizeObserver(updateScrollMargin);
    observer.observe(controls);
    return () => observer.disconnect();
  }, []);

  // 처음 열 때 주소의 필터를 읽는다
  useEffect(() => {
    const s = readUrl(years);
    /* eslint-disable react-hooks/set-state-in-effect -- 브라우저 주소는 첫 렌더 뒤에만 읽을 수 있다 */
    setTab(s.tab);
    try {
      setColumns(sessionStorage.getItem(gridColumnsKey) === "3" ? 3 : 2);
    } catch { /* 저장이 제한된 탭에서는 현재 화면의 선택을 사용한다. */ }
    setCollection(curated || s.collection === "everyday" ? s.collection : "all");
    setSort(s.sort);
    setTag(s.tag);
    setQuery(s.q);
    setApplied(s.q);
    setYear(!curated && s.pantry ? null : s.year);
    setPantryActive(s.pantry);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    const onPop = () => {
      const n = readUrl(years);
      setTab(n.tab);
      setCollection(curated || n.collection === "everyday" ? n.collection : "all");
      setSort(n.sort);
      setTag(n.tag);
      setQuery(n.q);
      setApplied(n.q);
      setYear(!curated && n.pantry ? null : n.year);
      setPantryActive(n.pantry);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [years, curated]);

  function toggleColumns() {
    if (gridRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const cards = gridRef.current.querySelectorAll<HTMLElement>("li[data-motion-result]");
      previousCardBounds.current = new Map(Array.from(cards, (card) => [card, card.getBoundingClientRect()]));
    }
    const next = columns === 2 ? 3 : 2;
    try {
      sessionStorage.setItem(gridColumnsKey, String(next));
    } catch { /* 저장할 수 없어도 보기 전환은 가능하다. */ }
    setColumns(next);
  }

  useLayoutEffect(() => {
    const before = previousCardBounds.current;
    previousCardBounds.current = null;
    if (!before) return;
    const animations: Animation[] = [];
    for (const [card, from] of before) {
      const to = card.getBoundingClientRect();
      if (!to.width || Math.min(from.top, to.top) > window.innerHeight || Math.max(from.bottom, to.bottom) < 0) continue;
      animations.push(card.animate([
        { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})` },
        { transform: "none" },
      ], { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }));
    }
    return () => { for (const animation of animations) animation.cancel(); };
  }, [columns]);

  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (collection !== "all") p.set("collection", collection);
    if (tab !== "전체") p.set("cat", tab);
    if (sort !== "급상승순") p.set("sort", sort);
    if (tag) p.set("tag", tag);
    if (applied.trim()) p.set("q", applied.trim());
    if (year !== null) p.set("year", String(year));
    if (pantryActive) p.set("pantry", "1");
    const next = p.size ? `?${p}` : window.location.pathname;
    if (next !== window.location.search && !(next === window.location.pathname && !window.location.search)) {
      window.history.pushState(null, "", next);
    }
  }, [ready, tab, sort, tag, applied, year, collection, pantryActive]);

  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const onScroll = () => {
      setShowTop(window.scrollY > 900);
      setSearchDocked(feed.getBoundingClientRect().top <= headerHeight());
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const trendFoods = useMemo(() => curated
    ? foods.filter((food) => matchesCollection(food, "trends")).sort(compareTrendPeriod)
    : foods, [foods, curated]);
  const counts = useMemo(() => {
    const view = collection === "everyday" ? "all" : collection;
    const matchesPantry = (food: Food) => !pantryActive || pantryMatch(food, pantry.items, need.items) !== null;
    const visible = trendFoods.filter((food) => matchesCollection(food, view, today) && matchesPantry(food));
    const favorites = (view === "all" ? foods : visible).filter((food) => likes.items.includes(food.slug) && matchesPantry(food));
    const c: Record<string, number> = { 전체: visible.length, 찜: favorites.length, [everydayTab]: foods.filter((food) => matchesCollection(food, "everyday")).length };
    for (const f of visible) c[f.category] = (c[f.category] ?? 0) + 1;
    return c;
  }, [foods, trendFoods, likes.items, collection, today, pantryActive, pantry.items, need.items]);

  const q = applied.trim();
  const unified = collection === "all" && (tab === "찜" || (tab === "전체" && Boolean(q || pantryActive)));
  const leadFood = trendFoods[0];
  const filtering = Boolean(q || tag || tab !== "전체" || year !== null || collection !== "all" || pantryActive);
  const history = trendHistory.filter((item) => item.year === year);

  useEffect(() => {
    if (!ready || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = Array.from(resultsRef.current?.querySelectorAll("[data-motion-result]") ?? []).slice(0, 4);
    const animations: Animation[] = [];
    // 검색 때문에 스크롤할 때도 화면에 들어온 결과부터 전환한다.
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        animations.push(target.animate(
          [{ translate: "0 12px" }, { translate: "0 0" }],
          { duration: 360, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        ));
      }
    }, { threshold: 0.15 });
    targets.forEach((target) => observer.observe(target));
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, [ready, tab, sort, tag, q, year, collection, pantryActive]);

  const list = useMemo(() => {
    const source = collection === "everyday" || unified ? foods : trendFoods;
    const search = normalizeSearch(q);
    const filtered = source.filter(
      (f) =>
        (tab === "전체" || (tab === "찜" ? likes.items.includes(f.slug) : f.category === tab)) &&
        (!tag || f.tags.includes(tag)) &&
        (!curated || !year || f.history?.years.includes(year)) &&
        matchesCollection(f, collection, today) &&
        (!pantryActive || pantryMatch(f, pantry.items, need.items) !== null) &&
        (!search || [f.name, f.why, f.history?.note ?? "", ...f.ingredients.map((item) => item.name)]
          .some((text) => normalizeSearch(text).includes(search))),
    );
    const by: Record<Sort, (a: Food, b: Food) => number> = {
      급상승순: curated && collection !== "everyday" ? compareTrendPeriod : (a, b) => a.rank - b.rank,
      좋아요순: (a, b) => b.likes - a.likes,
      조리시간순: (a, b) => (a.kind === "discovery" ? Infinity : a.cookMinutes) - (b.kind === "discovery" ? Infinity : b.cookMinutes),
    };
    return filtered.sort((a, b) => pantryActive ? pantryMatch(a, pantry.items, need.items)!.missing.length - pantryMatch(b, pantry.items, need.items)!.missing.length || by[sort](a, b) : by[sort](a, b));
  }, [foods, trendFoods, sort, tag, tab, likes.items, q, year, curated, collection, today, pantryActive, pantry.items, need.items, unified]);

  const scrollToList = () => {
    const feed = feedRef.current;
    if (!feed) return;
    // 검색 줄과 필터 높이가 바뀌어도 고정 영역이 시작하는 위치는 같다.
    window.scrollTo({ top: Math.ceil(window.scrollY + feed.getBoundingClientRect().top - headerHeight()), behavior: scrollBehavior() });
  };
  /** 목록 시작이 화면 위나 고정 필터 아래에 있으면 다시 드러낸다. */
  const toList = () => {
    const el = listRef.current;
    if (el && el.getBoundingClientRect().top < headerHeight() + (filterControlsRef.current?.offsetHeight ?? 0)) {
      scrollToList();
    }
  };
  const pickTab = (t: Tab | typeof everydayTab) => {
    if (t === everydayTab) {
      setCollection("everyday");
      setTab("전체");
      setYear(null);
      setTag(null);
      toList();
      return;
    }
    if (collection === "everyday") setCollection("all");
    if (!curated) setYear(null);
    setTab(t);
    toList();
  };
  const reset = () => {
    setPantryActive(false);
    setCollection("all");
    setYear(null);
    setTab("전체");
    setTag(null);
    setQuery("");
    setApplied("");
  };
  const browse = (everyday: boolean) => {
    reset();
    setSort("급상승순");
    if (everyday) setCollection("everyday");
    const url = everyday ? "/?collection=everyday#list" : "/#list";
    if (window.location.pathname + window.location.search + window.location.hash !== url) {
      window.history.pushState(null, "", url);
    }
    listRef.current?.focus({ preventScroll: true });
    scrollToList();
  };
  const pickYear = (value: number) => {
    setPantryActive(false);
    setYear(value);
    setTab("전체");
    setTag(null);
    setQuery("");
    setApplied("");
    toList();
  };
  const updateQuery = (value: string) => {
    setQuery(value);
    if (!value) setApplied("");
  };
  const submitSearch = () => {
    if (!curated) setYear(null);
    setMobileSearchOpen(false);
    setApplied(query);
    track("search", { search_term: "redacted", query_length: query.trim().length });
    scrollToList();
  };

  const collectionTitle = collection === "everyday" ? everydayTab : unified ? "음식 둘러보기" : collections.find(({ value }) => value === collection)!.label;
  const defaultTitle = curated || collection === "everyday" ? collectionTitle : filtering ? "전체" : trendTabLabel;
  const title = [tab === "전체" ? defaultTitle : tab === "찜" ? "찜한 음식" : tab, year && `${year}년 화제`, tag && `#${tag}`, q && `'${q}' 검색`]
    .filter(Boolean)
    .join(" · ");
  const ListHeading = leadFood ? "h2" : "h1";

  return (
    <>
      <ExploreHeader
        active="food"
        onHome={reset}
        search={
          <>
            <button
              ref={searchButtonRef}
              type="button"
              aria-label="음식 검색 열기"
              aria-expanded={searchDocked ? undefined : mobileSearchOpen}
              className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-muted md:hidden"
              onClick={() => {
                if (!searchDocked) flushSync(() => setMobileSearchOpen(true));
                document.getElementById(searchDocked ? "list-q" : "q")?.focus();
              }}
            >
              <Search className="size-5" aria-hidden />
            </button>
            {!searchDocked && (
              <div
                className={cn("w-full min-w-0 max-md:absolute max-md:inset-x-0 max-md:top-full max-md:border-b max-md:bg-card max-md:px-[var(--hero-gutter)] max-md:py-2 md:max-w-[17rem]", !mobileSearchOpen && "max-md:hidden")}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && mobileSearchOpen) {
                    setMobileSearchOpen(false);
                    searchButtonRef.current?.focus();
                  }
                }}
              >
                <FoodSearch id="q" className="w-full" query={query} onQueryChange={updateQuery} onSearch={submitSearch} />
              </div>
            )}
          </>
        }
        actions={
            <nav aria-label="바로가기" className="flex items-center gap-1 text-sm md:gap-2">
              <Link href="/about#partners" className="hidden min-h-11 items-center px-2.5 text-muted-foreground hover:text-foreground xl:inline-flex">
                제휴 안내
              </Link>
              <button
                type="button"
                aria-pressed={tab === "찜"}
                onClick={() => {
                  setCollection("all");
                  setYear(null);
                  setTab(tab === "찜" ? "전체" : "찜");
                  scrollToList();
                }}
                className="motion-press flex h-11 min-w-11 items-center justify-center gap-1 rounded-md px-2 font-bold text-foreground aria-pressed:bg-accent aria-pressed:text-white md:gap-1.5 md:px-3"
              >
                <Heart className="size-4" aria-hidden />
                <LikeCount />
              </button>
            </nav>
        }
      />

      <main>
      {leadFood && <HomeFeature foods={trendFoods.slice(0, 3)} guideFoods={trendFoods} curated={curated} onBrowse={browse} />}

      <div className="w-full border-t bg-feed-surface">
      {/* 모바일 검색 줄이 생길 때 브라우저가 목록 위치를 보정해 고정 필터 뒤로 올리지 않게 한다. */}
      <div ref={feedRef} className="mx-auto w-full max-w-[1400px] px-5 [overflow-anchor:none]">
        <section ref={filterControlsRef} aria-label="필터 설정" className="sticky top-[var(--explore-header-height)] z-20 bg-feed-surface">
          <div className={cn("flex min-h-16 items-center gap-x-3 border-b", searchDocked && "max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-y-2 max-md:pb-2")}>
            <nav aria-label="카테고리" className={cn("flex min-w-0 flex-1 gap-4 overflow-x-auto md:gap-8 [scrollbar-width:thin]", searchDocked && "max-md:col-span-2")}>
              {categoryTabs.map((t) => {
                const selected = t === everydayTab ? collection === "everyday" : collection !== "everyday" && tab === t;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-current={selected ? "true" : undefined}
                    onClick={() => pickTab(t)}
                    className={cn(
                      "motion-press motion-category flex min-h-16 shrink-0 items-center gap-2 border-b-[3px] border-transparent px-1 text-left text-base font-semibold whitespace-nowrap text-body hover:text-foreground",
                      selected && "border-primary font-bold text-accent hover:text-accent",
                    )}
                  >
                    <span>{t === "전체" ? trendTabLabel : t === "찜" ? "찜한 음식" : t}</span>
                    <span className="text-meta tabular-nums">{counts[t] ?? 0}</span>
                  </button>
                );
              })}
            </nav>
            {searchDocked && (
              <FoodSearch id="list-q" className="w-full md:w-56 md:shrink-0" query={query} onQueryChange={updateQuery} onSearch={submitSearch} />
            )}
            <button type="button" aria-expanded={filtersOpen} aria-controls="food-filters" onClick={() => setFiltersOpen(!filtersOpen)} className="motion-press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-input bg-card px-3 text-base font-bold hover:bg-secondary md:px-4">
              <SlidersHorizontal className="size-4" aria-hidden />필터<ChevronDown className={cn("hidden size-4 transition-transform md:block", filtersOpen && "rotate-180")} aria-hidden />
            </button>
          </div>
          <aside id="food-filters" aria-label="음식 필터" hidden={!filtersOpen} className="motion-reveal max-h-[40svh] min-w-0 overflow-y-auto border-b bg-card px-4 py-2 md:px-6">
            {(curated || year === null) && <nav aria-label="정렬과 태그" className="flex flex-wrap items-center gap-2 py-3">
              {sortOptions.filter((s) => !curated || s !== "좋아요순").map((s) => (
                <button key={s} type="button" aria-pressed={sort === s} onClick={() => setSort(s)} className={chipClass}>
                  {curated && s === "급상승순" ? (collection === "everyday" ? "추천순" : "최신 유행순") : s}
                </button>
              ))}
              <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />
              {tagOptions.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tag === t}
                  onClick={() => setTag(tag === t ? null : t)}
                  className={cn(chipClass, "lg:px-3")}
                >
                  #{t}
                </button>
              ))}
            </nav>}
            {collection !== "everyday" && years.length > 0 && <nav aria-label="유행 연도" className="flex flex-wrap items-center gap-2 border-t py-3">
              <button type="button" aria-pressed={year === null} onClick={() => setYear(null)} className={chipClass}>전체 연도</button>
              {years.map((y) => <button key={y} type="button" aria-pressed={year === y} onClick={() => { setYear(y); toList(); }} className={cn(chipClass, "lg:px-2")}>{y}년</button>)}
            </nav>}
            {!curated && collection !== "everyday" && <YearFilter year={year} onChange={pickYear} onClear={() => setYear(null)} />}
          </aside>
        </section>

        <div>
        <div className="min-w-0">
          <div id="list" ref={listRef} tabIndex={-1} className="scroll-mt-16 pt-6 pb-14">
            {curated && collection !== "everyday" && <nav aria-label="음식 모음" className="mb-4 flex flex-wrap gap-2">
              {collections.map(({ value, label }) => <button key={value} type="button" aria-pressed={collection === value} onClick={() => { setCollection(value); toList(); }} className="motion-press min-h-11 rounded-md border border-line-strong px-4 text-sm font-semibold text-foreground hover:bg-card aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background">{label}</button>)}
            </nav>}
            <PantryFinder foods={foods} active={pantryActive} onChange={(active) => { setPantryActive(active); if (active) setYear(null); }} />
            <div ref={resultsRef}>
            <div data-motion-result aria-live="polite" className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <ListHeading className="text-2xl font-bold tracking-tight">{pantryActive ? "보유 재료로 찾기" : !curated && year !== null ? `${year}년 유행 음식` : title}</ListHeading>
              <span className="text-sm text-muted-foreground">{!curated && year !== null ? history.length : list.length}개</span>
              {filtering && (
                <button type="button" onClick={reset} className="motion-press min-h-11 text-sm font-bold text-accent underline">
                  전체 보기
                </button>
              )}
            </div>
            {(curated || collection === "everyday") && <p className="mt-1 max-w-[42em] text-meta leading-relaxed text-muted-foreground">{collection === "recent" ? "최근 30일 안에 서비스에 처음 등록한 음식이에요. 등록일은 유행 시작일과 달라요." : collection === "everyday" ? "유행 순위와 별개로, 집에서 해먹기 좋은 레시피를 모았어요." : unified ? "유행 음식과 일상 레시피를 함께 찾아요." : "출처에서 확인한 유행 시기가 최근인 음식부터 보여줘요."}</p>}
            {!curated && year !== null ? (
              <>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">당시 보도로 살펴본 유행 음식이에요. 순위가 아닌 대표 사례이며, 연도는 유행이 확인된 시기를 뜻해요.</p>
                <ul className="m-0 list-none divide-y p-0">
                  {history.map((item) => (
                    <li key={item.name} data-motion-result className="flex flex-col gap-3 py-6">
                      <span className="text-sm font-bold text-accent">{item.year}년</span>
                      <h3 className="text-2xl font-black">{item.name}</h3>
                      <p className="text-base leading-relaxed text-body">{item.summary}</p>
                      <span className="text-xs text-muted-foreground">AI 요약</span>
                      <div className="flex flex-wrap items-center gap-4">
                        <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-bold underline">출처: {item.source}<span className="sr-only"> (새 창)</span></a>
                        {item.recipeSlug && foods.some((food) => food.slug === item.recipeSlug) && <Link href={`/food/${item.recipeSlug}`} className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground hover:text-primary-foreground">레시피 보기</Link>}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            ) : list.length === 0 ? (
              <div data-motion-result className="flex flex-col items-center gap-3 py-16 text-center">
                <p className="text-base text-body">
                  {tab === "찜" ? "아직 찜한 음식이 없어요. 음식 옆 하트를 눌러 보세요." : collection === "recent" && !q && !tag && tab === "전체" ? "최근 30일에 등록일이 확인된 새 음식이 없어요. 유행 음식과 유행 기록을 둘러보세요." : "맞는 음식이 없어요. 다른 말로 찾아보세요."}
                </p>
                <button type="button" onClick={reset} className="motion-press min-h-11 rounded-lg bg-primary px-5 font-bold text-white">
                  {curated ? "전체 음식 보기" : "전체 순위 보기"}
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  aria-label={columns === 2 ? "현재 크게 보기, 모아 보기로 전환" : "현재 모아 보기, 크게 보기로 전환"}
                  aria-controls="food-grid"
                  onClick={toggleColumns}
                  className="motion-press mt-3 ml-auto flex size-11 items-center justify-center rounded-full border bg-card text-foreground hover:bg-muted"
                >
                  <GridIcon className="size-5" aria-hidden />
                </button>
                <ol ref={gridRef} id="food-grid" className={cn("food-grid m-0 mt-2 grid list-none gap-2 p-0 pb-8 sm:gap-4 lg:gap-6", columns === 2 ? "grid-cols-2" : "grid-cols-3")}>
                  {list.map((food, i) => (
                    <Fragment key={food.slug}>
                      <FoodCard food={food} columns={columns} heading={leadFood ? "h3" : "h2"} unranked={collection === "everyday" || pantryActive} match={pantryActive ? pantryMatch(food, pantry.items, need.items) : null} />
                      {i === columns - 1 && list.length > columns && (
                        <li className="col-span-full list-none">
                          <AdSlot label="인피드" className="my-7 h-[130px]" />
                        </li>
                      )}
                    </Fragment>
                  ))}
                </ol>
              </>
            )}
            </div>
            {!filtering && !curated && (
              <p className="mt-7 flex min-h-14 w-full items-center justify-center rounded-xl border-[1.5px] border-primary text-base font-bold">
                11위부터는 트렌드 수집이 연결되면 보여요
              </p>
            )}
          </div>
        </div>
        </div>
      </div>
      </div>
      </main>

      {showTop && (
        <button
          type="button"
          aria-label="맨 위로"
          onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior() })}
          className="motion-press fixed right-4 bottom-5 z-20 flex size-12 items-center justify-center rounded-full bg-primary text-white shadow-bar"
        >
          <ArrowUp className="size-5" aria-hidden />
        </button>
      )}
    </>
  );
}
