import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RestaurantDirectory } from "@/components/restaurants/restaurant-directory";
import { restaurantRegionPath, restaurantRegions } from "@/data/restaurants";
import { SITE_NAME } from "@/data/site";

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
  return region ? { title: `${region.name} 음식점 | ${SITE_NAME}`, alternates: { canonical: restaurantRegionPath(region.id) } } : {};
}

export default async function RestaurantRegionPage({ params }: PageProps<"/restaurants/region/[region]">) {
  const region = await getRegion(params);
  if (!region) notFound();
  return <RestaurantDirectory region={region.id} />;
}
