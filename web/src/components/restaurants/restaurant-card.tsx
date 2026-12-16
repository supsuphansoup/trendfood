import Image from "next/image";
import Link from "next/link";
import { menuBoardNames, restaurantPath, restaurantPhotoPath, restaurantRegions, restaurantViewSources, type RestaurantSummary } from "@/data/restaurants";
import { cn } from "@/lib/utils";

const formatViews = new Intl.NumberFormat("ko-KR");

/** 사진은 변경 금지 조건(공공누리 제3유형)이 많아 자르지 않고 전체를 보여 준다. 사진이 없으면 식당 벽의 세로 차림표로 대신한다. */
export function RestaurantPicture({ restaurant: { slug, menus, photo }, alt = "", eager = false, className }: {
  restaurant: { slug: string; menus: { name: string }[]; photo?: { width: number; height: number } };
  alt?: string;
  eager?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("@container relative aspect-[3/2] overflow-hidden rounded-photo", photo ? "bg-muted" : "bg-key", className)}>
      {photo ? (
        <Image src={restaurantPhotoPath(slug)} alt={alt} width={photo.width} height={photo.height} loading={eager ? "eager" : "lazy"} className="size-full object-contain" />
      ) : (
        <div aria-hidden className="flex h-full items-start justify-center gap-[3.2cqw]">
          {menuBoardNames(menus).map((name) => (
            <span key={name} className="flex h-[90%] items-center justify-center bg-card py-[2cqw] text-[max(0.75rem,7.6cqw)] leading-tight font-extrabold whitespace-nowrap text-foreground [text-orientation:upright] [writing-mode:vertical-rl]">
              {name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function RestaurantCard({ restaurant, rank, eager }: { restaurant: RestaurantSummary; rank?: number; eager?: boolean }) {
  const region = restaurantRegions.find(({ id }) => id === restaurant.region)?.name;
  const featured = restaurant.menus.filter(({ highlight }) => highlight);
  const menus = (featured.length ? featured : restaurant.menus).slice(0, 2).map(({ name }) => name).join(", ");
  return (
    <Link href={restaurantPath(restaurant.slug)} className="group block text-foreground">
      <RestaurantPicture restaurant={restaurant} eager={eager} />
      <div className="mt-2.5 flex items-baseline gap-1.5">
        {rank !== undefined && <span className="shrink-0 text-base font-black tabular-nums text-primary sm:text-lg">{rank}위</span>}
        <h3 className="min-w-0 text-base leading-snug font-bold wrap-anywhere tracking-tight underline-offset-4 group-hover:text-key group-hover:underline sm:text-lg">{restaurant.name}</h3>
      </div>
      <p className="mt-0.5 text-sm wrap-anywhere text-body">{menus}</p>
      <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{region} {restaurant.district} {restaurant.category}</p>
      {restaurant.portalViews && (
        <p className="mt-0.5 text-xs tabular-nums text-muted-foreground sm:text-sm">{restaurantViewSources[restaurant.region]?.name} 조회 {formatViews.format(restaurant.portalViews.count)}회</p>
      )}
    </Link>
  );
}
