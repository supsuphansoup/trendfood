"use client";

import { ArrowUpRight, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useExploreListPosition } from "@/components/explore-header";
import { RestaurantCard } from "@/components/restaurants/restaurant-card";
import { RestaurantMap } from "@/components/restaurants/restaurant-map";
import { pickWithPhotos, restaurantKind, restaurantKinds, restaurantRegionPath, restaurantRegions, restaurantViewSources, type RestaurantKind, type RestaurantRanking, type RestaurantRegion, type RestaurantSummary } from "@/data/restaurants";

const rankingLabels = { popular: "검색량순", rising: "급상승순" } as const;
const regions = [{ id: undefined, name: "전체" }, ...restaurantRegions];
type Mode = "regions" | "all" | "views" | keyof typeof rankingLabels;
type Row = { restaurant: RestaurantSummary; rank?: number };
const sortButton = "min-h-11 rounded-md px-3 text-sm font-bold text-muted-foreground aria-pressed:bg-key-bg aria-pressed:text-key";
const kindButton = "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-line-strong bg-card px-3.5 text-sm font-bold whitespace-nowrap hover:border-primary hover:text-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";
const normalizeSearch = (text: string) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

function directoryHref(region: RestaurantRegion | undefined, query: string, kind?: RestaurantKind, mode?: string) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (kind) params.set("kind", kind);
  if (mode) params.set("mode", mode);
  return restaurantRegionPath(region) + (params.size ? `?${params}` : "");
}

function RestaurantGrid({ rows }: { rows: Row[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-7 p-0 sm:gap-x-5 sm:gap-y-9 lg:grid-cols-3">
      {rows.map(({ restaurant, rank }) => <li key={restaurant.slug} className="min-w-0"><RestaurantCard restaurant={restaurant} rank={rank} /></li>)}
    </ul>
  );
}

export function RestaurantResults({ region, restaurants, rankings, viewRanks }: {
  region?: RestaurantRegion;
  restaurants: RestaurantSummary[];
  rankings: (Omit<RestaurantRanking, "entries"> & { rows: { restaurant: RestaurantSummary; rank: number }[] })[];
  viewRanks: Partial<Record<string, number>>;
}) {
  const router = useRouter();
  const regionName = regions.find(({ id }) => id === region)?.name;
  const viewSource = region && restaurantViewSources[region];
  const viewCount = Object.keys(viewRanks).length;
  const hasViews = viewCount > 0;
  const defaultMode: Mode = rankings.find(({ kind }) => kind === "popular")?.kind ??
    (hasViews ? "views" : rankings[0]?.kind ?? (region ? "all" : "regions"));
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<RestaurantKind>();
  const [ready, setReady] = useState(false);
  useExploreListPosition("restaurants", ready);

  useEffect(() => {
    const readUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const q = (params.get("q") ?? "").slice(0, 100);
      const sort = params.get("mode");
      const nextKind = restaurantKinds.find(({ id }) => id === params.get("kind"))?.id;
      setQuery(q);
      setKind(nextKind);
      setMode(sort === "all" || (sort === "views" && hasViews) ? sort :
        rankings.find(({ kind }) => kind === sort)?.kind ?? (q.trim() || nextKind ? "all" : defaultMode));
    };
    readUrl();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 주소는 첫 렌더 뒤에 읽는다.
    setReady(true);
    window.addEventListener("popstate", readUrl);
    return () => window.removeEventListener("popstate", readUrl);
  }, [defaultMode, hasViews, rankings]);

  const update = (value: string, sort: Mode, nextKind = kind) => {
    setQuery(value);
    setKind(nextKind);
    setMode(sort);
    const implicitMode = value.trim() || nextKind ? "all" : defaultMode;
    window.history.replaceState(null, "", directoryHref(region, value, nextKind, sort === implicitMode ? undefined : sort));
  };
  const reset = () => {
    setQuery("");
    setKind(undefined);
    setMode(defaultMode);
    window.history.replaceState(null, "", directoryHref(region, ""));
  };
  const chooseKind = (nextKind?: RestaurantKind) => {
    setKind(nextKind);
    setMode("all");
    const implicitMode = query.trim() || nextKind ? "all" : defaultMode;
    window.history.replaceState(null, "", directoryHref(region, query, nextKind, implicitMode === "all" ? undefined : "all"));
  };
  const ranking = rankings.find(({ kind }) => kind === mode);
  const terms = query.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);
  // 검색으로 일부 지점을 걸러도 지역 목록의 원래 등수를 유지한다.
  const sourceRows = ranking ? ranking.rows : restaurants
    .map((restaurant) => ({ restaurant, rank: Object.hasOwn(viewRanks, restaurant.slug) ? viewRanks[restaurant.slug] : undefined }))
    .filter(({ rank }) => mode !== "views" || rank !== undefined);
  const matches: Row[] = terms.length ? sourceRows.filter(({ restaurant }) => {
    const fields = [restaurant.name, restaurant.category, restaurant.district, restaurant.address,
      restaurantRegions.find(({ id }) => id === restaurant.region)?.name ?? "",
      ...restaurant.menus.map(({ name }) => name)].map(normalizeSearch);
    return terms.every((term) => fields.some((field) => field.includes(term)));
  }) : sourceRows;
  const rows = kind ? matches.filter(({ restaurant }) => restaurantKind(restaurant.category) === kind) : matches;
  const unranked = hasViews && mode === "all" ? rows.filter(({ rank }) => rank === undefined) : [];
  const ranked = unranked.length ? rows.filter(({ rank }) => rank !== undefined) : rows;
  const browsing = mode === "regions";
  const title = ranking ? (ranking.kind === "popular" ? "음식점 검색량 순위" : "급상승 음식점") :
    mode === "views" ? `${viewSource?.name} 조회수 순위` : "확인된 음식점";

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-[1240px] px-5 pt-5 pb-12 sm:px-8 md:pt-10 md:pb-16">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h1 className="text-3xl font-black tracking-tight md:text-5xl">{region ? `${regionName} 음식점` : "지역별 음식점"}</h1>
          <div className="flex w-full gap-2 md:w-[22rem]">
            {!browsing && (
              <select
                aria-label="음식점 지역"
                value={region ?? ""}
                onChange={(event) => router.push(directoryHref(regions.find(({ id }) => id === event.target.value)?.id, query, kind))}
                className="min-h-11 max-w-[40%] rounded-md border border-input bg-card px-2 text-sm font-semibold md:hidden"
              >
                {regions.map(({ id, name }) => <option key={name} value={id ?? ""}>{name}</option>)}
              </select>
            )}
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden />
              <input
                type="search"
                aria-label="음식점 이름이나 메뉴로 검색"
                placeholder="음식점, 메뉴 검색"
                value={query}
                maxLength={100}
                onChange={(event) => update(event.target.value, event.target.value.trim() || kind ? "all" : defaultMode)}
                className="h-11 w-full rounded-md border border-input bg-card pr-2 pl-9 text-base placeholder:text-muted-foreground"
              />
            </div>
          </div>
        </div>

        {browsing ? (
          <>
            <div className="mt-5 md:mt-9">
              <RestaurantMap restaurants={restaurants} regionHref={(id) => directoryHref(id, query)} onShowAll={() => update("", "all")} />
            </div>
            {restaurantKinds.map(({ id, name }) => {
              const all = restaurants.filter(({ category }) => restaurantKind(category) === id);
              return (
                <section key={id} aria-labelledby={`restaurant-kind-${id}`} className="mt-11 md:mt-16">
                  <div className="mb-3 flex items-center justify-between gap-3 md:mb-4">
                    <h2 id={`restaurant-kind-${id}`} className="text-2xl font-black tracking-tight md:text-3xl">{name}</h2>
                    <button type="button" onClick={() => { chooseKind(id); window.scrollTo({ top: 0, behavior: "instant" }); }} className="min-h-11 shrink-0 text-sm font-bold text-key underline underline-offset-4">
                      <span className="sr-only">{name} </span>{all.length}곳 모두 보기
                    </button>
                  </div>
                  <ul className="-mx-5 flex snap-x scroll-px-5 list-none gap-3 overflow-x-auto px-5 pb-2 sm:-mx-8 sm:scroll-px-8 sm:px-8 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0">
                    {pickWithPhotos(all, 4).map((restaurant) => (
                      <li key={restaurant.slug} className="w-[68%] shrink-0 snap-start sm:w-[42%] md:w-auto"><RestaurantCard restaurant={restaurant} /></li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        ) : (
          <div className="mt-3 grid items-start gap-7 md:mt-8 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-9">
            <nav aria-label="음식점 지역" className="sticky top-[calc(var(--explore-header-height)+1rem)] hidden max-h-[calc(100svh-var(--explore-header-height)-2rem)] flex-col gap-0.5 overflow-y-auto md:flex">
              {regions.map(({ id, name }) => (
                <Link
                  key={name}
                  href={directoryHref(id, query, kind)}
                  onClick={() => { if (!id && !region) reset(); }}
                  aria-current={region === id ? "page" : undefined}
                  className="inline-flex min-h-9 shrink-0 items-center rounded-lg px-4 text-sm font-semibold text-foreground hover:bg-muted aria-[current=page]:bg-key-bg aria-[current=page]:text-key"
                >
                  {name}
                </Link>
              ))}
            </nav>
            <div className="min-w-0">
              <div role="group" aria-label="음식 종류" className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1.5 sm:-mx-8 sm:px-8 md:mx-0 md:flex-wrap md:pb-5 md:overflow-visible md:px-0">
                <button type="button" aria-pressed={!kind} onClick={() => chooseKind(undefined)} className={kindButton}>전체</button>
                {restaurantKinds.map(({ id, name }) => {
                  const count = restaurants.filter(({ category }) => restaurantKind(category) === id).length;
                  return count > 0 && (
                    <button key={id} type="button" aria-pressed={kind === id} onClick={() => chooseKind(id)} className={kindButton}>
                      {name} <span className="text-xs font-semibold tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>
              <section aria-labelledby="restaurant-results-title">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-2 md:mb-5">
                  <div className="flex items-baseline gap-2">
                    <h2 id="restaurant-results-title" className="text-xl font-black tracking-tight">{title}</h2>
                    <span role="status" className="whitespace-nowrap text-sm font-semibold text-muted-foreground">{rows.length}곳</span>
                  </div>
                  {!region && (
                    <button type="button" onClick={reset} className="min-h-11 text-sm font-bold text-key underline underline-offset-4">지역 지도 보기</button>
                  )}
                  {(rankings.length > 0 || hasViews) && (
                    <div role="group" aria-label="음식점 정렬" className="flex w-full flex-wrap gap-1 md:w-auto">
                      {hasViews && <button type="button" aria-pressed={mode === "views"} onClick={() => update(query, "views")} className={sortButton}>조회수순</button>}
                      {rankings.map((item) => (
                        <button key={item.kind} type="button" aria-pressed={mode === item.kind} onClick={() => update(query, item.kind)} className={sortButton}>
                          {rankingLabels[item.kind]}
                        </button>
                      ))}
                      <button type="button" aria-pressed={mode === "all"} onClick={() => update(query, "all")} className={sortButton}>
                        전체 목록{hasViews && <span className="ml-1 tabular-nums"> {restaurants.length}곳</span>}
                      </button>
                    </div>
                  )}
                </div>
                {mode === "views" && (
                  <p className="mb-2.5 text-sm text-muted-foreground md:mb-4">등록 {restaurants.length}곳 중 {viewCount}곳, 소개 페이지 누적 조회</p>
                )}
                {ranking && (
                  <p className="mb-3 text-sm text-muted-foreground">
                    {ranking.metric} <span className="whitespace-nowrap">{ranking.from} ~ {ranking.through}</span>{" "}
                    <a className="inline-flex min-h-11 items-center font-semibold text-key underline underline-offset-4" href={ranking.source.url} target="_blank" rel="noopener noreferrer">
                      {ranking.source.title}<span className="sr-only"> (새 창)</span>
                    </a>
                  </p>
                )}
                {!rows.length ? (
                  <div className="rounded-md bg-muted px-4 py-8 text-sm text-body">
                    <p>{terms.length || kind ? "조건에 맞는 음식점이 없어요." : "메뉴를 확인한 음식점을 준비 중이에요."}</p>
                    {terms.length > 0 && (
                      <button type="button" className="mr-4 min-h-11 font-bold text-key underline underline-offset-4" onClick={() => update("", kind ? "all" : defaultMode)}>검색 지우기</button>
                    )}
                    {kind && (
                      <button type="button" className="min-h-11 font-bold text-key underline underline-offset-4" onClick={() => chooseKind(undefined)}>모든 음식 종류 보기</button>
                    )}
                  </div>
                ) : (
                  <>
                    {ranked.length > 0 && <RestaurantGrid rows={ranked} />}
                    {unranked.length > 0 && (
                      <>
                        {ranked.length > 0 && <p className="mt-9 mb-4 border-t pt-4 text-base font-bold">조회수 미확인</p>}
                        <RestaurantGrid rows={unranked} />
                      </>
                    )}
                  </>
                )}
              </section>
              <div className="mt-8 flex flex-wrap items-center justify-between gap-x-4 border-t pt-2 text-sm text-muted-foreground">
                <p className="py-2">사진 출처와 이용 조건은 각 음식점 페이지에 있어요.</p>
                {!rankings.some((item) => item.kind === "popular") && (
                  <a href="https://korean.visitkorea.or.kr/main/area_chart.do" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-key hover:underline">
                    월간 검색량 순위<span className="sr-only"> (한국관광공사, 내비게이션 목적지 검색 기준, 새 창)</span>
                    <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
