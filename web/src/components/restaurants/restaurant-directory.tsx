import Link from "next/link";
import { restaurantListings, restaurantRegionPath, restaurantRegions, type RestaurantRegion } from "@/data/restaurants";
import { restaurantCatalog } from "@/lib/restaurants";
import { RestaurantResults } from "@/components/restaurants/restaurant-results";

export function RestaurantDirectory({ region }: { region?: RestaurantRegion }) {
  const listing = restaurantListings(restaurantCatalog, region);
  const regions = [{ id: undefined, name: "전체" }, ...restaurantRegions];
  const regionName = regions.find(({ id }) => id === region)?.name;
  return (
    <main className="flex-1">
      <div className="mx-auto max-w-[1100px] px-5 pt-7 pb-12 sm:px-8 md:pt-11 md:pb-16">
        <h1 className="text-4xl font-black tracking-tight md:text-5xl">{region ? `${regionName} 음식점` : "지역별 음식점"}</h1>
        <p className="mt-3 text-base text-body">지역을 고르고 음식점의 메뉴를 살펴보세요.</p>
        <div className="mt-8 grid items-start gap-7 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-9">
          <nav aria-label="음식점 지역" className="flex flex-wrap gap-2 md:flex-col md:gap-1">
            {regions.map(({ id, name }) => (
              <Link
                key={name}
                href={restaurantRegionPath(id)}
                aria-current={region === id ? "page" : undefined}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-4 text-sm font-semibold text-foreground hover:bg-muted aria-[current=page]:border-transparent aria-[current=page]:bg-key-bg aria-[current=page]:text-key md:justify-start md:border-transparent"
              >
                {name}
              </Link>
            ))}
          </nav>
          <div>
            <RestaurantResults key={region ?? "all"} {...listing} />
            {!listing.rankings.some(({ kind }) => kind === "popular") && (
              <a
                href="https://korean.visitkorea.or.kr/main/area_chart.do"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-11 items-center px-3 text-sm font-semibold text-key underline underline-offset-4 sm:px-4"
              >
                한국관광공사 월간 음식점 순위 보기<span className="sr-only"> (새 창)</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
