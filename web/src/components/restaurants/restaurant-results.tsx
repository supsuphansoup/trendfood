"use client";

import { ArrowUpRight, ChevronRight, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useExploreListPosition } from "@/components/explore-header";
import { restaurantPath, restaurantPhotoPath, restaurantRegionPath, restaurantRegions, type Restaurant, type RestaurantRegion, type restaurantListings } from "@/data/restaurants";

const rankingLabels = { popular: "검색량순", rising: "급상승순" } as const;
const regions = [{ id: undefined, name: "전체" }, ...restaurantRegions];
type Mode = "regions" | "all" | "views" | keyof typeof rankingLabels;
const formatViews = new Intl.NumberFormat("ko-KR");
const normalizeSearch = (text: string) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");

function directoryHref(region: RestaurantRegion | undefined, query: string, mode?: string) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (mode) params.set("mode", mode);
  return restaurantRegionPath(region) + (params.size ? `?${params}` : "");
}

function RestaurantRow({ restaurant, rank }: { restaurant: Restaurant; rank?: number }) {
  const region = restaurantRegions.find(({ id }) => id === restaurant.region)?.name;
  const featured = restaurant.menus.filter(({ highlight }) => highlight);
  const menus = (featured.length ? featured : restaurant.menus).slice(0, 2).map(({ name }) => name).join(" · ");
  const { photo, visitBusanViews } = restaurant;
  return (
    <Link
      href={restaurantPath(restaurant.slug)}
      className="group flex min-h-24 items-center gap-3 px-3 py-4 hover:bg-muted focus-visible:bg-muted sm:gap-4 sm:px-4"
    >
      {rank !== undefined && <span className="shrink-0 text-xl font-black tabular-nums text-key">{rank}<span className="text-xs">위</span></span>}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-muted-foreground sm:text-sm">{region} {restaurant.district}<span aria-hidden> · </span>{restaurant.category}</p>
        <h3 className="mt-1 text-lg font-bold wrap-anywhere tracking-tight group-hover:text-key sm:text-xl">{restaurant.name}</h3>
        <p className="mt-1 text-sm wrap-anywhere text-body">{menus}</p>
        {visitBusanViews && (
          <p className="mt-1 text-xs font-semibold tabular-nums text-muted-foreground">비짓부산 조회 {formatViews.format(visitBusanViews.count)}회</p>
        )}
      </div>
      {photo && (
        <Image src={restaurantPhotoPath(restaurant.slug)} alt="" width={photo.width} height={photo.height} className="h-auto w-24 shrink-0 sm:w-36" />
      )}
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

export function RestaurantResults({ region, restaurants, rankings }: ReturnType<typeof restaurantListings> & { region?: RestaurantRegion }) {
  const router = useRouter();
  const regionName = regions.find(({ id }) => id === region)?.name;
  const hasViews = Boolean(region && restaurants.some(({ visitBusanViews }) => visitBusanViews));
  const defaultMode: Mode = rankings.find(({ kind }) => kind === "popular")?.kind ??
    (hasViews ? "views" : rankings[0]?.kind ?? (region ? "all" : "regions"));
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [query, setQuery] = useState("");
  const [ready, setReady] = useState(false);
  useExploreListPosition("restaurants", ready);

  useEffect(() => {
    const readUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const q = (params.get("q") ?? "").slice(0, 100);
      const sort = params.get("mode");
      setQuery(q);
      setMode(sort === "all" || (sort === "views" && hasViews) ? sort :
        rankings.find(({ kind }) => kind === sort)?.kind ?? (q.trim() ? "all" : defaultMode));
    };
    readUrl();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 주소는 첫 렌더 뒤에 읽는다.
    setReady(true);
    window.addEventListener("popstate", readUrl);
    return () => window.removeEventListener("popstate", readUrl);
  }, [defaultMode, hasViews, rankings]);

  const update = (value: string, sort: typeof mode) => {
    setQuery(value);
    setMode(sort);
    const implicitMode = value.trim() ? "all" : defaultMode;
    window.history.replaceState(null, "", directoryHref(region, value, sort === implicitMode ? undefined : sort));
  };
  const ranking = rankings.find(({ kind }) => kind === mode);
  const terms = query.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);
  const sourceRows = ranking ? ranking.rows : restaurants
    .filter(({ visitBusanViews }) => mode !== "views" || visitBusanViews)
    .map((restaurant) => ({ restaurant, rank: undefined }));
  const rows = terms.length ? sourceRows.filter(({ restaurant }) => {
    const fields = [restaurant.name, restaurant.category, restaurant.district, restaurant.address,
      restaurantRegions.find(({ id }) => id === restaurant.region)?.name ?? "",
      ...restaurant.menus.map(({ name }) => name)].map(normalizeSearch);
    return terms.every((term) => fields.some((field) => field.includes(term)));
  }) : sourceRows;
  const title = ranking ? (ranking.kind === "popular" ? "음식점 검색량 순위" : "급상승 음식점") :
    mode === "views" ? "비짓부산 조회순" : "확인된 음식점";

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-[1100px] px-5 pt-5 pb-12 sm:px-8 md:pt-10 md:pb-16">
        <h1 className="text-3xl font-black tracking-tight md:text-5xl">{region ? `${regionName} 음식점` : "지역별 음식점"}</h1>
        <div className={`mt-4 grid items-start gap-7 md:mt-7 md:gap-9${region ? " md:grid-cols-[12rem_minmax(0,1fr)]" : ""}`}>
          {region && (
            <nav aria-label="음식점 지역" className="hidden flex-col gap-1 md:flex">
              {regions.map(({ id, name }) => (
                <Link
                  key={name}
                  href={directoryHref(id, query)}
                  aria-current={region === id ? "page" : undefined}
                  className="inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-semibold text-foreground hover:bg-muted aria-[current=page]:bg-key-bg aria-[current=page]:text-key"
                >
                  {name}
                </Link>
              ))}
            </nav>
          )}
          <div>
            <div className="mb-3 flex gap-2 md:mb-4">
              {region && (
                <select
                  aria-label="음식점 지역"
                  value={region ?? ""}
                  onChange={(event) => router.push(directoryHref(regions.find(({ id }) => id === event.target.value)?.id, query))}
                  className="min-h-11 max-w-[40%] rounded-md border bg-card px-2 text-sm font-semibold md:hidden"
                >
                  {regions.map(({ id, name }) => <option key={name} value={id ?? ""}>{name}</option>)}
                </select>
              )}
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground" aria-hidden />
                <input
                  type="search"
                  aria-label="음식점 이름이나 메뉴로 검색"
                  placeholder="음식점 · 메뉴 검색"
                  value={query}
                  maxLength={100}
                  onChange={(event) => update(event.target.value, event.target.value.trim() ? "all" : defaultMode)}
                  className="h-11 w-full rounded-md border bg-card pr-2 pl-9 text-base placeholder:text-muted-foreground"
                />
              </div>
            </div>
            {!region && (
              <nav aria-label="음식점 지역" className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-5 md:mb-6">
                {restaurantRegions.map(({ id, name }) => (
                  <Link key={id} href={directoryHref(id, query)} className="flex min-h-11 items-center justify-between gap-1 rounded-md border bg-card px-3 text-sm font-semibold hover:border-key hover:text-key sm:px-4">
                    {name}<ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                ))}
              </nav>
            )}
            {!region && !terms.length && (
              <button type="button" aria-expanded={mode === "all"} onClick={() => update("", mode === "all" ? "regions" : "all")} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-key hover:underline">
                {mode === "all" ? "전체 음식점 접기" : "전체 음식점 보기"}<ChevronRight className="size-4" aria-hidden />
              </button>
            )}
            {mode !== "regions" && (
              <section aria-labelledby="restaurant-results-title">
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2">
                    <div className="flex items-baseline gap-2">
                      <h2 id="restaurant-results-title" className="text-xl font-black tracking-tight">
                        {title}
                      </h2>
                      <span role="status" className="whitespace-nowrap text-sm font-semibold text-muted-foreground">{rows.length}곳</span>
                    </div>
                    {!rankings.some(({ kind }) => kind === "popular") && (
                      <a
                        href="https://korean.visitkorea.or.kr/main/area_chart.do"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-key hover:underline sm:text-sm"
                      >
                        월간 음식점 검색량 순위<span className="sr-only"> (한국관광공사, 내비게이션 목적지 검색 기준, 새 창)</span>
                        <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
                      </a>
                    )}
                    {(rankings.length > 0 || hasViews) && (
                      <div role="group" aria-label="음식점 정렬" className="flex w-full flex-wrap gap-1">
                        <button type="button" aria-pressed={mode === "all"} onClick={() => update(query, "all")} className="min-h-11 rounded-md px-3 text-sm font-bold text-muted-foreground aria-pressed:bg-key-bg aria-pressed:text-key">전체 목록</button>
                        {hasViews && <button type="button" aria-pressed={mode === "views"} onClick={() => update(query, "views")} className="min-h-11 rounded-md px-3 text-sm font-bold text-muted-foreground aria-pressed:bg-key-bg aria-pressed:text-key">조회수순</button>}
                        {rankings.map(({ kind }) => (
                          <button key={kind} type="button" aria-pressed={mode === kind} onClick={() => update(query, kind)} className="min-h-11 rounded-md px-3 text-sm font-bold text-muted-foreground aria-pressed:bg-key-bg aria-pressed:text-key">
                            {rankingLabels[kind]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {mode === "views" && (
                    <p className="mb-2 text-sm text-muted-foreground">비짓부산 소개 페이지 누적 조회수 기준</p>
                  )}
                  {ranking && (
                    <p className="px-3 text-sm text-muted-foreground sm:px-4">
                      {ranking.metric} <span className="whitespace-nowrap">{ranking.from} ~ {ranking.through}</span>{" "}
                      <a className="inline-flex min-h-11 items-center font-semibold text-key underline underline-offset-4" href={ranking.source.url} target="_blank" rel="noopener noreferrer">
                        {ranking.source.title}<span className="sr-only"> (새 창)</span>
                      </a>
                    </p>
                  )}
                  {!rows.length ? (
                    <div className="border-t px-3 py-6 text-sm text-muted-foreground sm:px-4">
                      <p>{terms.length ? "검색 결과가 없어요." : "메뉴를 확인한 음식점을 준비 중이에요."}</p>
                      {terms.length > 0 && (
                        <button type="button" className="min-h-11 font-bold text-key underline underline-offset-4" onClick={() => update("", defaultMode)}>검색 지우기</button>
                      )}
                    </div>
                  ) : (
                    <ul className="m-0 list-none divide-y border-y p-0">
                      {rows.map(({ restaurant, rank }) => <li key={restaurant.slug}><RestaurantRow restaurant={restaurant} rank={rank} /></li>)}
                    </ul>
                  )}
                </section>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
