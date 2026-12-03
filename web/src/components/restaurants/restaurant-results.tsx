"use client";

import { ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { restaurantPath, restaurantPhotoPath, restaurantRegions, type Restaurant, type restaurantListings } from "@/data/restaurants";

const rankingLabels = { popular: "검색량순", rising: "급상승순" } as const;

function RestaurantRow({ restaurant, rank }: { restaurant: Restaurant; rank?: number }) {
  const region = restaurantRegions.find(({ id }) => id === restaurant.region)?.name;
  const featured = restaurant.menus.filter(({ highlight }) => highlight);
  const menus = (featured.length ? featured : restaurant.menus).slice(0, 2).map(({ name }) => name).join(" · ");
  const { photo } = restaurant;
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
      </div>
      {photo && (
        <Image src={restaurantPhotoPath(restaurant.slug)} alt="" width={photo.width} height={photo.height} className="h-auto w-24 shrink-0 sm:w-36" />
      )}
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

export function RestaurantResults({ restaurants, rankings }: ReturnType<typeof restaurantListings>) {
  const [mode, setMode] = useState<"all" | "popular" | "rising">(
    rankings.find(({ kind }) => kind === "popular")?.kind ?? rankings[0]?.kind ?? "all",
  );
  const ranking = rankings.find(({ kind }) => kind === mode);
  const rows = ranking ? ranking.rows : restaurants.map((restaurant) => ({ restaurant, rank: undefined }));
  return (
    <section aria-labelledby="restaurant-results-title">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 sm:px-4">
        <h2 id="restaurant-results-title" className="text-xl font-black tracking-tight">
          {ranking ? (ranking.kind === "popular" ? "음식점 검색량 순위" : "급상승 음식점") : "확인된 음식점"}
        </h2>
        {rankings.length > 0 && (
          <div role="group" aria-label="음식점 정렬" className="flex flex-wrap gap-1">
            <button type="button" aria-pressed={mode === "all"} onClick={() => setMode("all")} className="min-h-11 rounded-md px-3 text-sm font-bold text-muted-foreground aria-pressed:bg-key-bg aria-pressed:text-key">전체 목록</button>
            {rankings.map(({ kind }) => (
              <button key={kind} type="button" aria-pressed={mode === kind} onClick={() => setMode(kind)} className="min-h-11 rounded-md px-3 text-sm font-bold text-muted-foreground aria-pressed:bg-key-bg aria-pressed:text-key">
                {rankingLabels[kind]}
              </button>
            ))}
          </div>
        )}
      </div>
      {ranking && (
        <p className="px-3 text-sm text-muted-foreground sm:px-4">
          {ranking.metric} <span className="whitespace-nowrap">{ranking.from} ~ {ranking.through}</span>{" "}
          <a className="inline-flex min-h-11 items-center font-semibold text-key underline underline-offset-4" href={ranking.source.url} target="_blank" rel="noopener noreferrer">
            {ranking.source.title}<span className="sr-only"> (새 창)</span>
          </a>
        </p>
      )}
      {!rows.length ? (
        <p className="border-t px-3 py-6 text-sm text-muted-foreground sm:px-4">메뉴를 확인한 음식점을 준비 중이에요.</p>
      ) : (
        <ul className="m-0 list-none divide-y border-y p-0">
          {rows.map(({ restaurant, rank }) => <li key={restaurant.slug}><RestaurantRow restaurant={restaurant} rank={rank} /></li>)}
        </ul>
      )}
    </section>
  );
}
