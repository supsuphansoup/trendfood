import Link from "next/link";
import { ExploreNav } from "@/components/explore-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteLogo } from "@/components/site-logo";

export default function RestaurantsLayout({ children }: LayoutProps<"/restaurants">) {
  return (
    <>
      <header className="explore-site-header border-b bg-card">
        <div className="flex px-[var(--hero-gutter)] py-2.5">
          <Link href="/" className="flex min-h-11 items-center min-[361px]:max-md:[&>img]:w-32">
            <SiteLogo />
          </Link>
        </div>
        <ExploreNav active="restaurants" />
      </header>
      {children}
      <SiteFooter />
    </>
  );
}
