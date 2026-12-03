import { restaurantListings, type RestaurantRegion } from "@/data/restaurants";
import { restaurantCatalog } from "@/lib/restaurants";
import { RestaurantResults } from "@/components/restaurants/restaurant-results";

export function RestaurantDirectory({ region }: { region?: RestaurantRegion }) {
  return <RestaurantResults key={region ?? "all"} region={region} {...restaurantListings(restaurantCatalog, region)} />;
}
