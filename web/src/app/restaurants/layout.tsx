import { ExploreHeader } from "@/components/explore-header";
import { SiteFooter } from "@/components/site-footer";

export default function RestaurantsLayout({ children }: LayoutProps<"/restaurants">) {
  return (
    <>
      <ExploreHeader active="restaurants" />
      {children}
      <SiteFooter />
    </>
  );
}
