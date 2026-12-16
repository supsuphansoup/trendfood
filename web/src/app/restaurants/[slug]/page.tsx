import { ArrowUpRight, ChevronLeft, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { ExploreListLink } from "@/components/explore-header";
import { RestaurantCard, RestaurantPicture } from "@/components/restaurants/restaurant-card";
import { notFound } from "next/navigation";
import { restaurantKind, restaurantMapEmbedUrl, restaurantMapUrl, restaurantPath, restaurantPhotoPath, restaurantRegionPath, restaurantRegions, restaurantSummary, restaurantViewSources } from "@/data/restaurants";
import { pageMeta, restaurantJson, safeJson } from "@/data/seo";
import { SITE_NAME } from "@/data/site";
import { restaurantCatalog } from "@/lib/restaurants";

export const dynamicParams = false;
export function generateStaticParams() {
  return restaurantCatalog.restaurants.map(({ slug }) => ({ slug }));
}

async function getRestaurant(params: PageProps<"/restaurants/[slug]">["params"]) {
  const { slug } = await params;
  return restaurantCatalog.restaurants.find((restaurant) => restaurant.slug === slug);
}

export async function generateMetadata({ params }: PageProps<"/restaurants/[slug]">): Promise<Metadata> {
  const restaurant = await getRestaurant(params);
  return restaurant ? {
    title: `${restaurant.name} 메뉴와 위치 | ${SITE_NAME}`,
    ...pageMeta({
      title: `${restaurant.name} 메뉴와 위치`,
      path: restaurantPath(restaurant.slug),
      description: `${restaurant.name}의 메뉴와 위치를 확인하세요. ${restaurant.address}`,
      ...(restaurant.photo ? { image: { url: restaurantPhotoPath(restaurant.slug), alt: restaurant.photo.alt } } : {}),
    }),
  } : {};
}

const formatPrice = new Intl.NumberFormat("ko-KR");
const detailSections = [
  { id: "popular-menu", label: "인기 메뉴" },
  { id: "restaurant-menu", label: "메뉴" },
  { id: "restaurant-map", label: "지도" },
] as const;

export default async function RestaurantPage({ params }: PageProps<"/restaurants/[slug]">) {
  const restaurant = await getRestaurant(params);
  if (!restaurant) notFound();
  const popular = restaurant.menus.filter(({ highlight }) => highlight === "인기");
  const featured = restaurant.menus.filter(({ highlight }) => highlight === "대표");
  const { location, photo, portalViews } = restaurant;
  const regionName = restaurantRegions.find(({ id }) => id === restaurant.region)!.name;
  const neighbors = restaurantCatalog.restaurants.filter(({ region, slug }) => region === restaurant.region && slug !== restaurant.slug);
  const kind = restaurantKind(restaurant.category);
  // 같은 지역에서 같은 종류를 먼저 보여 준다. 시작 위치를 음식점마다 달리해 늘 같은 곳만 나오지 않게 한다.
  const start = restaurantCatalog.restaurants.indexOf(restaurant) % neighbors.length;
  const rotated = [...neighbors.slice(start), ...neighbors.slice(0, start)].filter(({ photo }) => photo);
  const nearby = [...rotated.filter(({ category }) => restaurantKind(category) === kind), ...rotated.filter(({ category }) => restaurantKind(category) !== kind)]
    .slice(0, 4).map(restaurantSummary);
  return (
    <main className="flex-1">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(restaurantJson(restaurant)) }} />
      <div className="mx-auto max-w-[1100px] px-5 pt-4 pb-12 sm:px-8 md:pt-6 md:pb-16">
        <ExploreListLink section="restaurants" href={restaurantRegionPath(restaurant.region)} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-key">
          <ChevronLeft className="size-4" aria-hidden /> 음식점 목록
        </ExploreListLink>
        <div className="mt-1 grid items-start gap-3 md:mt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-10">
          <div className="min-w-0">
            <p className="mb-2 text-sm font-semibold text-muted-foreground">{regionName} {restaurant.district} {restaurant.category}</p>
            <h1 className="text-4xl font-black tracking-tight wrap-anywhere md:text-5xl">{restaurant.name}</h1>
            <nav aria-label="음식점 상세 바로가기" className="mt-3 flex flex-wrap gap-x-4 border-b sm:gap-x-6 md:mt-5">
              {detailSections.map(({ id, label }) => (
                <a key={id} href={`#${id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center font-bold text-key hover:underline underline-offset-4">
                  {label}
                </a>
              ))}
            </nav>
            <section aria-labelledby="popular-menu" className="mt-5 md:mt-7">
              <h2 id="popular-menu" tabIndex={-1} className="scroll-mt-24 text-xl font-black tracking-tight">인기 메뉴</h2>
              {popular.length === 0 && (
                <p className="mt-2 text-sm text-body">인기 메뉴는 확인 중이에요.{featured.length > 0 && " 대표 메뉴를 살펴보세요."}</p>
              )}
              {(popular.length > 0 || featured.length > 0) && (
                <ul className="mt-3 flex list-none flex-wrap gap-2 p-0" aria-label={popular.length ? "확인된 인기 메뉴" : "대표 메뉴"}>
                  {(popular.length ? popular : featured).map(({ name }) => (
                    <li key={name} className="rounded-md bg-key-bg px-3 py-2 text-sm font-bold text-key">{name}</li>
                  ))}
                </ul>
              )}
            </section>
          </div>
          {photo ? (
            <figure className="min-w-0 max-md:order-first">
              <RestaurantPicture restaurant={restaurant} alt={photo.alt} eager className="rounded-feature" />
              <figcaption className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                <a href={photo.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-key underline underline-offset-4">
                  {photo.source.title}<span className="sr-only"> (사진 출처, 새 창)</span>
                </a>
                <a href={photo.license.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-key underline underline-offset-4">
                  {photo.license.title}<span className="sr-only"> (사진 이용 조건, 새 창)</span>
                </a>
                {photo.changes && <span>{photo.changes}</span>}
              </figcaption>
            </figure>
          ) : (
            <div className="hidden md:block"><RestaurantPicture restaurant={restaurant} className="rounded-feature" /></div>
          )}
        </div>
        <div className="mt-7 grid items-start gap-8 md:mt-9 md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.64fr)] md:gap-10">
          <div className="min-w-0">
            <section aria-labelledby="restaurant-menu">
              <h2 id="restaurant-menu" tabIndex={-1} className="mb-3 scroll-mt-24 text-xl font-black tracking-tight">확인된 메뉴</h2>
              <ul className="m-0 list-none divide-y border-y p-0">
                {restaurant.menus.map(({ name, highlight, portion, price }) => (
                  <li key={name} className="flex min-h-12 items-center justify-between gap-4 py-2.5">
                    <span className="min-w-0 text-sm font-semibold sm:text-base">
                      <span>{name}</span>
                      {highlight === "인기" && <span className="ml-2 rounded bg-key-bg px-1.5 py-0.5 text-xs font-bold text-key">인기</span>}
                      {highlight === "대표" && <span className="ml-2 text-xs font-medium text-muted-foreground">대표</span>}
                      {portion && <span className="ml-2 text-xs font-medium whitespace-nowrap text-muted-foreground">{portion}</span>}
                    </span>
                    {price !== undefined && <span className="shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums">{formatPrice.format(price)}원</span>}
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <div className="min-w-0">
            <section aria-labelledby="restaurant-map" className="mb-7">
              <h2 id="restaurant-map" tabIndex={-1} className="scroll-mt-24 text-xl font-black tracking-tight">지점 지도</h2>
              <p className="mt-3 flex items-start gap-2 text-sm text-body sm:text-base">
                <MapPin className="mt-0.5 size-4 shrink-0 text-key" aria-hidden />{restaurant.address}
              </p>
              {location && (
                <div className="mt-3 overflow-hidden rounded-lg border bg-muted">
                  <iframe title={`${restaurant.name} 위치 지도`} src={restaurantMapEmbedUrl(location)} loading="lazy" className="block h-60 w-full border-0" />
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                <a href={restaurantMapUrl(restaurant.address)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground">
                  카카오맵에서 보기<ArrowUpRight className="size-4" aria-hidden /><span className="sr-only"> (새 창)</span>
                </a>
                {location && (
                  <a href={location.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs font-semibold text-key underline underline-offset-4">
                    위치 출처<span className="sr-only"> ({location.source.title}, 새 창)</span>
                  </a>
                )}
              </div>
            </section>
            <section aria-labelledby="restaurant-sources" className="border-t pt-4">
              <h2 id="restaurant-sources" className="text-lg font-black tracking-tight">확인 날짜와 출처</h2>
              <p className="mt-2 text-sm text-muted-foreground"><time dateTime={restaurant.checkedAt}>{restaurant.checkedAt}</time> 확인</p>
              <ul className="mt-2 list-none p-0">
                {restaurant.sources.map(({ title, url }) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-semibold text-key underline underline-offset-4">
                      {title}<span className="sr-only"> (새 창)</span>
                    </a>
                  </li>
                ))}
              </ul>
              {portalViews && (
                <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                  <a href={portalViews.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-key underline underline-offset-4">
                    {restaurantViewSources[restaurant.region]?.name} 조회수 출처<span className="sr-only"> (새 창)</span>
                  </a>
                  <span><time dateTime={portalViews.checkedAt}>{portalViews.checkedAt}</time> 확인</span>
                </p>
              )}
            </section>
          </div>
        </div>
        {nearby.length > 0 && (
          <section aria-labelledby="nearby-restaurants" className="mt-12 border-t pt-8 md:mt-16">
            <h2 id="nearby-restaurants" className="mb-4 text-2xl font-black tracking-tight">{regionName}의 다른 음식점</h2>
            <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-7 p-0 sm:gap-x-5 md:grid-cols-4">
              {nearby.map((item) => <li key={item.slug} className="min-w-0"><RestaurantCard restaurant={item} /></li>)}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
