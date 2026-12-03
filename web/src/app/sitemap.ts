import type { MetadataRoute } from "next";
import { getPublishedFoods } from "@/lib/catalog";
import { foodUrl, SITE_URL } from "@/data/seo";
import { restaurantPath, restaurantRegionPath, restaurantRegions } from "@/data/restaurants";
import { restaurantCatalog } from "@/lib/restaurants";

export const dynamic = "force-static";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const foods = await getPublishedFoods();
  return [
    ...["", "/about", "/privacy", "/terms"].map((path) => ({ url: `${SITE_URL}${path}` })),
    ...foods.map((food) => ({ url: foodUrl(food.slug), ...(food.editorial?.checkedAt ? { lastModified: food.editorial.checkedAt } : {}) })),
    { url: `${SITE_URL}${restaurantRegionPath()}` },
    ...restaurantRegions.map(({ id }) => ({ url: `${SITE_URL}${restaurantRegionPath(id)}` })),
    ...restaurantCatalog.restaurants.map(({ slug, checkedAt }) => ({ url: `${SITE_URL}${restaurantPath(slug)}`, lastModified: checkedAt })),
  ];
}
