import Link from "next/link";
import { restaurantRegionPath } from "@/data/restaurants";
import { cn } from "@/lib/utils";

const destinations = [
  { id: "food", label: "음식", href: "/" },
  { id: "restaurants", label: "음식점", href: restaurantRegionPath() },
] as const;

export function ExploreNav({ active }: { active: (typeof destinations)[number]["id"] }) {
  return (
    <nav aria-label="서비스 탐색" className="flex gap-6 border-t px-[var(--hero-gutter)]">
      {destinations.map(({ id, label, href }) => (
        <Link
          key={id}
          href={href}
          aria-current={active === id ? "true" : undefined}
          className={cn(
            "inline-flex min-h-[var(--explore-tab-height)] min-w-11 items-center justify-center border-b-2 px-1 text-sm font-bold",
            active === id ? "border-accent text-key" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
