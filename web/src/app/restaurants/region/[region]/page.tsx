import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RestaurantDirectory } from "@/components/restaurants/restaurant-directory";
import { restaurantRegionPath, restaurantRegions } from "@/data/restaurants";
import { pageMeta } from "@/data/seo";
import { SITE_NAME } from "@/data/site";
import { restaurantCatalog } from "@/lib/restaurants";

export const dynamicParams = false;
export function generateStaticParams() {
  return restaurantRegions.map(({ id }) => ({ region: id }));
}

async function getRegion(params: PageProps<"/restaurants/region/[region]">["params"]) {
  const { region } = await params;
  return restaurantRegions.find(({ id }) => id === region);
}

export async function generateMetadata({ params }: PageProps<"/restaurants/region/[region]">): Promise<Metadata> {
  const region = await getRegion(params);
  if (!region) return {};
  const count = restaurantCatalog.restaurants.filter((restaurant) => restaurant.region === region.id).length;
  return { title: `${region.name} 음식점 | ${SITE_NAME}`, ...pageMeta({ title: `${region.name} 음식점`, path: restaurantRegionPath(region.id), description: `${region.name} 음식점 ${count}곳의 대표 메뉴, 가격, 위치를 확인하세요.` }) };
}

export default async function RestaurantRegionPage({ params }: PageProps<"/restaurants/region/[region]">) {
  const region = await getRegion(params);
  if (!region) notFound();
  return <RestaurantDirectory region={region.id} />;
}
