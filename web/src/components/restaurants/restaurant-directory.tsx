import { restaurantListings, restaurantSummary, type RestaurantRegion } from "@/data/restaurants";
import { restaurantCatalog } from "@/lib/restaurants";
import { RestaurantResults } from "@/components/restaurants/restaurant-results";

export function RestaurantDirectory({ region }: { region?: RestaurantRegion }) {
  const { restaurants, rankings, viewRanks } = restaurantListings(restaurantCatalog, region);
  return (
    <RestaurantResults
      key={region ?? "all"}
      region={region}
      restaurants={restaurants.map(restaurantSummary)}
      rankings={rankings.map((ranking) => ({ ...ranking, rows: ranking.rows.map(({ restaurant, rank }) => ({ restaurant: restaurantSummary(restaurant), rank })) }))}
      viewRanks={viewRanks}
    />
  );
}
