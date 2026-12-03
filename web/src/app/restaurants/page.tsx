import type { Metadata } from "next";
import { RestaurantDirectory } from "@/components/restaurants/restaurant-directory";
import { restaurantRegionPath } from "@/data/restaurants";
import { SITE_NAME } from "@/data/site";

export const metadata: Metadata = {
  title: `지역별 음식점 | ${SITE_NAME}`,
  description: "서울과 부산의 음식점을 둘러보고 지점별 대표 메뉴, 가격, 위치를 확인하세요.",
  alternates: { canonical: restaurantRegionPath() },
};

export default function RestaurantsPage() {
  return <RestaurantDirectory />;
}
