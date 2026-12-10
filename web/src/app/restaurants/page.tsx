import type { Metadata } from "next";
import { RestaurantDirectory } from "@/components/restaurants/restaurant-directory";
import { restaurantRegionPath, restaurantRegions } from "@/data/restaurants";
import { pageMeta } from "@/data/seo";
import { SITE_NAME } from "@/data/site";

export const metadata: Metadata = {
  title: `지역별 음식점 | ${SITE_NAME}`,
  ...pageMeta({
    title: "지역별 음식점",
    path: restaurantRegionPath(),
    description: `전국 ${restaurantRegions.length}개 지역의 음식점을 둘러보고 지점별 대표 메뉴, 가격, 위치를 확인하세요.`,
  }),
};

export default function RestaurantsPage() {
  return <RestaurantDirectory />;
}
