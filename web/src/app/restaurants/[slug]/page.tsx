import { ChevronLeft, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { restaurantMapUrl, restaurantPath, restaurantPhotoPath, restaurantRegionPath, restaurantRegions } from "@/data/restaurants";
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
    description: `${restaurant.name}의 메뉴와 위치를 확인하세요. ${restaurant.address}`,
    alternates: { canonical: restaurantPath(restaurant.slug) },
  } : {};
}

const formatPrice = new Intl.NumberFormat("ko-KR");

export default async function RestaurantPage({ params }: PageProps<"/restaurants/[slug]">) {
  const restaurant = await getRestaurant(params);
  if (!restaurant) notFound();
  const region = restaurantRegions.find(({ id }) => id === restaurant.region);
  const featured = restaurant.menus.filter(({ highlight }) => highlight);
  const hasPopularMenu = featured.some(({ highlight }) => highlight === "인기");
  const { photo } = restaurant;
  return (
    <main className="flex-1">
      <div className="mx-auto max-w-[1100px] px-5 pt-4 pb-12 sm:px-8 md:pt-6 md:pb-16">
        <Link href={restaurantRegionPath(restaurant.region)} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-key">
          <ChevronLeft className="size-4" aria-hidden /> {region?.name} 음식점
        </Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-5 border-b pb-6 md:mt-5 md:pb-8">
          <div>
            <p className="mb-2 text-sm font-semibold text-muted-foreground">{restaurant.category}</p>
            <h1 className="text-4xl font-black tracking-tight md:text-5xl">{restaurant.name}</h1>
            <p className="mt-4 flex items-center gap-2 text-sm text-body sm:text-base"><MapPin className="size-4 shrink-0" aria-hidden />{restaurant.address}</p>
          </div>
          <a href={restaurantMapUrl(restaurant.address)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground">
            카카오맵에서 보기<span className="sr-only"> (새 창)</span>
          </a>
        </div>
        <div className="mt-7 grid items-start gap-8 md:mt-9 md:grid-cols-[minmax(0,1fr)_minmax(15rem,0.64fr)] md:gap-10">
          <div className="min-w-0">
            {featured.length > 0 && (
              <section aria-labelledby="featured-menu" className="mb-7 rounded-lg border border-line-strong bg-muted p-4 sm:p-5">
                <h2 id="featured-menu" className="text-lg font-black tracking-tight">{hasPopularMenu ? "인기·대표 메뉴" : "대표 메뉴"}</h2>
                <ul className="mt-3 flex list-none flex-wrap gap-2 p-0">
                  {featured.map(({ name, highlight }) => (
                    <li key={name} className="rounded-md bg-key-bg px-3 py-2 text-sm font-bold text-key">
                      {name}{hasPopularMenu && <span className="ml-2 text-xs">{highlight}</span>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section aria-labelledby="restaurant-menu">
              <h2 id="restaurant-menu" className="mb-3 text-xl font-black tracking-tight">확인된 메뉴</h2>
              <ul className="m-0 list-none divide-y border-y p-0">
                {restaurant.menus.map(({ name, portion, price }) => (
                  <li key={name} className="flex min-h-12 items-center justify-between gap-4 py-2.5">
                    <span className="min-w-0 text-sm font-semibold sm:text-base">{name}{portion && <span className="ml-2 text-xs font-medium whitespace-nowrap text-muted-foreground">{portion}</span>}</span>
                    {price !== undefined && <span className="shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums">{formatPrice.format(price)}원</span>}
                  </li>
                ))}
              </ul>
            </section>
          </div>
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
    </main>
  );
}
