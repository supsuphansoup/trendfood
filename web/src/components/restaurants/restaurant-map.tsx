"use client";

import { MapPin } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { RestaurantPicture } from "@/components/restaurants/restaurant-card";
import { pickWithPhotos, restaurantMapTiles, restaurantPath, restaurantRegions, type RestaurantRegion, type RestaurantSummary } from "@/data/restaurants";

const regionName = (region: RestaurantRegion) => restaurantRegions.find(({ id }) => id === region)!.name;

/** 실제 위치대로 놓은 17개 지역. PC 에서 지역에 마우스나 초점을 두면 옆 사진이 그 지역 음식점으로 바뀐다. */
export function RestaurantMap({ restaurants, regionHref, onShowAll }: {
  restaurants: RestaurantSummary[];
  regionHref: (region: RestaurantRegion) => string;
  onShowAll: () => void;
}) {
  const [active, setActive] = useState<RestaurantRegion>("jeonnam");
  const [preview] = pickWithPhotos(restaurants.filter(({ region }) => region === active), 1);
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)] lg:gap-12">
      <nav aria-label="음식점 지역" className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {restaurantMapTiles.map(({ region, menu }) => (
          <Link
            key={region}
            href={regionHref(region)}
            onMouseEnter={() => setActive(region)}
            onFocus={() => setActive(region)}
            className={`flex min-h-[4.5rem] min-w-0 flex-col justify-between rounded-md bg-key-bg px-2 py-2 transition-colors duration-150 hover:bg-primary hover:text-primary-foreground focus-visible:bg-primary focus-visible:text-primary-foreground sm:min-h-24 sm:px-3 sm:py-2.5${region === active ? " max-lg:text-key lg:bg-primary lg:text-primary-foreground" : " text-key"}${region === "jeju" ? " col-start-2" : ""}`}
          >
            <span className="flex flex-wrap items-baseline justify-between gap-x-1">
              <span className="text-base leading-tight font-black sm:text-xl">{regionName(region)}</span>{" "}
              <span className="text-xs tabular-nums">{restaurants.filter((restaurant) => restaurant.region === region).length}곳</span>
            </span>{" "}
            <span className="text-xs leading-tight font-semibold sm:text-sm">{menu}</span>
          </Link>
        ))}
        <button type="button" onClick={onShowAll} className="col-span-2 flex min-h-[4.5rem] items-end justify-end rounded-md px-2 py-2 text-right text-sm font-bold text-key underline underline-offset-4 hover:bg-muted sm:min-h-24 sm:px-3 sm:text-base">
          전체 음식점 보기
        </button>
      </nav>
      {preview && (
        <Link href={restaurantPath(preview.slug)} className="group hidden text-foreground lg:block">
          <RestaurantPicture restaurant={preview} eager className="rounded-feature" />
          <p className="mt-4 text-3xl font-black tracking-tight group-hover:text-key">{preview.name}</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-base text-body">
            <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
            {regionName(preview.region)} {preview.district}, {preview.menus.slice(0, 3).map(({ name }) => name).join(", ")}
          </p>
        </Link>
      )}
    </div>
  );
}
