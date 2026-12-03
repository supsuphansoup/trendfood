import snapshot from "@/data/restaurants.json";
import { parseRestaurants } from "@/data/restaurants";
import { publicationDate } from "@/data/content";

export const restaurantCatalog = parseRestaurants(snapshot, publicationDate(new Date()));
