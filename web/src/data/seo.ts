import type { FoodRecord } from "./catalog-schema.ts";
import { restaurantPath, restaurantPhotoPath, restaurantRegionPath, restaurantRegions, type Restaurant } from "./restaurants.ts";
import { SITE_LOGO, SITE_NAME } from "./site.ts";

export const SITE_URL = "https://vviralfood.com";
export const foodUrl = (slug: string) => `${SITE_URL}/food/${encodeURIComponent(slug)}`;
/** 음식 상세 밖의 페이지용 설명·공유 미리보기(og/twitter). 사진이 없으면 로고를 쓴다. */
export function pageMeta({ title, description, path, image }: { title: string; description: string; path: string; image?: { url: string; alt: string } }) {
  return {
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: `${SITE_URL}${path}`, siteName: SITE_NAME, type: "website" as const, locale: "ko_KR", images: [image ?? { url: SITE_LOGO, alt: SITE_NAME }] },
  };
}
/** 음식점 상세의 구조화 정보: 가게(주소·좌표·메뉴·사진)와 이동 경로. 화면에 보이는 값만 넣는다. */
export function restaurantJson(restaurant: Restaurant) {
  const url = `${SITE_URL}${restaurantPath(restaurant.slug)}`;
  const region = restaurantRegions.find(({ id }) => id === restaurant.region)!;
  return [
    {
      "@context": "https://schema.org", "@type": "Restaurant", name: restaurant.name, url, servesCuisine: restaurant.category,
      address: { "@type": "PostalAddress", streetAddress: restaurant.address, addressRegion: region.name, addressCountry: "KR" },
      ...(restaurant.location ? { geo: { "@type": "GeoCoordinates", latitude: restaurant.location.latitude, longitude: restaurant.location.longitude } } : {}),
      ...(restaurant.photo ? { image: [`${SITE_URL}${restaurantPhotoPath(restaurant.slug)}`] } : {}),
      hasMenu: {
        "@type": "Menu",
        hasMenuItem: restaurant.menus.map((menu) => ({
          "@type": "MenuItem", name: menu.name,
          ...(menu.portion ? { description: menu.portion } : {}),
          ...(menu.price !== undefined ? { offers: { "@type": "Offer", price: menu.price, priceCurrency: "KRW" } } : {}),
        })),
      },
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { name: SITE_NAME, item: `${SITE_URL}/` },
        { name: "음식점", item: `${SITE_URL}${restaurantRegionPath()}` },
        { name: `${region.name} 음식점`, item: `${SITE_URL}${restaurantRegionPath(region.id)}` },
        { name: restaurant.name, item: url },
      ].map((entry, index) => ({ "@type": "ListItem", position: index + 1, ...entry })),
    },
  ];
}

export const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export function recipeJson(food: Omit<FoodRecord, "image" | "heroImage">, imageUrl?: string) {
  if (food.kind === "product" || food.kind === "discovery") return null;
  return {
    "@context": "https://schema.org", "@type": "Recipe", name: food.name,
    description: food.why, url: foodUrl(food.slug),
    ...(imageUrl ? { image: [new URL(imageUrl, SITE_URL).href] } : {}),
    ...(food.publishedAt ? { datePublished: food.publishedAt } : {}),
    ...(food.editorial?.checkedAt ? { dateModified: food.editorial.checkedAt } : {}),
    ...(food.cookMinutes > 0 && !/굳히|숙성|냉장|별도|추가|대기|휴지|식히/.test(food.cookLabel) ? { totalTime: `PT${food.cookMinutes}M` } : {}),
    recipeYield: food.servings,
    recipeIngredient: food.ingredients.map((item) => `${item.name}${item.amount ? ` ${item.amount}` : ""}`),
    recipeInstructions: food.steps.map((step, i) => ({ "@type": "HowToStep", text: step.text, url: `${foodUrl(food.slug)}#step-${i + 1}` })),
  };
}
