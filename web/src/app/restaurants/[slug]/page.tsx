import { ArrowUpRight, ChevronLeft, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { ExploreListLink } from "@/components/explore-header";
import { notFound } from "next/navigation";
import { restaurantMapEmbedUrl, restaurantMapUrl, restaurantPath, restaurantPhotoPath, restaurantRegionPath, restaurantViewSources } from "@/data/restaurants";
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
  return (
    <main className="flex-1">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(restaurantJson(restaurant)) }} />
      <div className="mx-auto max-w-[1100px] px-5 pt-4 pb-12 sm:px-8 md:pt-6 md:pb-16">
        <ExploreListLink section="restaurants" href={restaurantRegionPath(restaurant.region)} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-key">
          <ChevronLeft className="size-4" aria-hidden /> 음식점 목록
        </ExploreListLink>
        <div className="mt-3 md:mt-5">
          <p className="mb-2 text-sm font-semibold text-muted-foreground">{restaurant.category}</p>
          <h1 className="text-4xl font-black tracking-tight md:text-5xl">{restaurant.name}</h1>
        </div>
        <nav aria-label="음식점 상세 바로가기" className="mt-5 flex flex-wrap gap-x-4 border-b sm:gap-x-6 md:mt-7">
          {detailSections.map(({ id, label }) => (
            <a key={id} href={`#${id}`} className="inline-flex min-h-11 min-w-11 items-center justify-center font-bold text-key hover:underline underline-offset-4">
              {label}
            </a>
          ))}
        </nav>
        <div className="mt-7 grid items-start gap-8 md:mt-9 md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.64fr)] md:gap-10">
          <div className="min-w-0">
            <section aria-labelledby="popular-menu" className="mb-7 rounded-lg border border-line-strong bg-muted p-4 sm:p-5">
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
              {photo && (
                <figure className="mt-4">
                  <Image src={restaurantPhotoPath(restaurant.slug)} alt={photo.alt} width={photo.width} height={photo.height} className="h-auto w-full" />
                  <figcaption className="mt-2 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                    <a href={photo.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-key underline underline-offset-4">
                      {photo.source.title}<span className="sr-only"> (사진 출처, 새 창)</span>
                    </a>
                    <a href={photo.license.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-key underline underline-offset-4">
                      {photo.license.title}<span className="sr-only"> (사진 이용 조건, 새 창)</span>
                    </a>
                    {photo.changes && <span>{photo.changes}</span>}
                  </figcaption>
                </figure>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
