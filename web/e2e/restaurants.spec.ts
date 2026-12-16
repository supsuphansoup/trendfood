import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./test";
import { restaurantKind, restaurantKinds, restaurantRegions, type Restaurant } from "../src/data/restaurants";

const catalog = JSON.parse(readFileSync(new URL("../src/data/restaurants.json", import.meta.url), "utf8")) as { restaurants: Restaurant[] };

async function chooseRegion(page: Page, name: string) {
  await expect(page.getByRole("searchbox", { name: "음식점 이름이나 메뉴로 검색" })).toBeVisible();
  const select = page.getByRole("combobox", { name: "음식점 지역" });
  if (await select.isVisible()) {
    await select.selectOption({ label: name });
    await expect(select.locator("option:checked")).toHaveText(name);
  } else {
    const link = page.getByRole("navigation", { name: "음식점 지역" }).getByRole("link", { name: new RegExp(`^${name}(?: \\d+곳 .+)?$`) });
    await link.click();
    await expect(page.getByRole("heading", { name: `${name} 음식점`, level: 1 })).toBeVisible();
  }
}

test.beforeEach(async ({ page }) => {
  await page.route("https://www.openstreetmap.org/export/embed.html?**", (route) =>
    route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: "<!doctype html><html lang='ko'><title>위치 지도</title><div role='region' aria-label='지도'>지점 위치</div></html>",
    }),
  );
});

test("음식점 탭에서 지역을 고르고 대표 메뉴·가격·지도·출처를 확인한다", async ({ page }, info) => {
  await page.goto("/");
  const tabs = page.getByRole("navigation", { name: "서비스 탐색" });
  await expect(tabs.getByRole("link", { name: "음식", exact: true })).toHaveAttribute("aria-current", "true");
  await tabs.getByRole("link", { name: "음식점", exact: true }).click();
  await expect(page).toHaveURL(/\/restaurants\/?$/);
  await expect(tabs.getByRole("link", { name: "음식점", exact: true })).toHaveAttribute("aria-current", "true");
  await chooseRegion(page, "서울");
  await expect(page.getByRole("heading", { name: "서울 음식점", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "명동교자 본점" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "해운대암소갈비집" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "확인된 음식점" }).getByRole("listitem")).toHaveCount(
    catalog.restaurants.filter(({ region }) => region === "seoul").length,
  );
  await expect(page.getByRole("link", { name: /봉피양 방이본관/ })).toContainText("평양냉면");
  await page.screenshot({ path: `test-results/restaurants-seoul-list-${info.project.name}.png`, fullPage: true });
  await chooseRegion(page, "부산");
  await expect(page).toHaveURL(/\/restaurants\/region\/busan\/?$/);
  await expect(page.getByRole("heading", { name: "비짓부산 조회수 순위" })).toBeVisible();
  await expect(page.getByRole("button", { name: "급상승순" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^월간 검색량 순위/ })).toHaveAttribute("href", "https://korean.visitkorea.or.kr/main/area_chart.do");
  await expect(page.getByRole("button", { name: "검색량순" })).toHaveCount(0);
  const thumbnail = page.getByRole("link", { name: /신창국밥 본점/ }).locator("img");
  await thumbnail.scrollIntoViewIfNeeded();
  await expect.poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(960);
  await expect(page.getByRole("link", { name: /합천일류돼지국밥/ }).locator("img")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "명동교자 본점" })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: `test-results/restaurants-list-${info.project.name}.png`, fullPage: true });

  await page.getByRole("link", { name: /해운대암소갈비집/ }).click();
  await expect(page).toHaveURL(/\/restaurants\/haeundae-amsogalbijip\/?$/);
  await expect(page.getByRole("heading", { name: "해운대암소갈비집", level: 1 })).toBeVisible();
  const popular = page.getByRole("region", { name: "인기 메뉴" });
  await expect(popular.getByText("인기 메뉴는 확인 중이에요.", { exact: false })).toBeVisible();
  await expect(popular.getByRole("list", { name: "대표 메뉴" }).getByText("생갈비", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "확인된 메뉴" }).getByText("63,000원", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /카카오맵에서 보기/ })).toHaveAttribute(
    "href", `https://map.kakao.com/link/search/${encodeURIComponent("부산 해운대구 해운대해변로 333")}`,
  );
  await expect(page.getByRole("link", { name: /해운대암소갈비집 공식 메뉴/ })).toHaveAttribute("href", "https://www.haeundaegalbi.com/galbi");
  const sources = page.getByRole("region", { name: "확인 날짜와 출처" });
  await expect(sources.locator("time").first()).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}$/);
  await expect(sources.getByRole("link", { name: /비짓부산 조회수 출처/ })).toHaveAttribute("href", /visitbusan\.net\/.+uc_seq=2370$/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/restaurants-detail-${info.project.name}.png`, fullPage: true });

  await page.goBack();
  await expect(page.getByRole("heading", { name: "부산 음식점", exact: true })).toBeVisible();
  await page.getByRole("link", { name: /신창국밥 본점/ }).click();
  const featured = page.getByRole("list", { name: "확인된 인기 메뉴" });
  await expect(featured.getByRole("listitem")).toHaveText(["이북식 순대"]);
  const menu = page.getByRole("region", { name: "확인된 메뉴" });
  await expect(menu.getByRole("listitem").filter({ hasText: "이북식 순대" })).toContainText("인기");
  await expect(menu.getByText(/\d원/)).toHaveCount(0);
  const photo = page.getByRole("img", { name: "신창국밥 본점의 파란 간판과 입구" });
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(960);
  await expect(page.getByRole("link", { name: /부산광역시 서구청.*사진 출처/ })).toHaveAttribute("href", /^https:\/\/www\.bsseogu\.go\.kr\//);
  await expect(page.getByRole("link", { name: /공공누리 제3유형/ })).toHaveAttribute("href", "https://www.kogl.or.kr/info/licenseType3.do");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/restaurants-photo-detail-${info.project.name}.png`, fullPage: true });
  await page.getByRole("link", { name: "음식점 목록", exact: true }).click();
  await expect(page).toHaveURL(/\/restaurants\/region\/busan\/?$/);
});

test("없는 지역·음식점은 정적 상세를 만들지 않는다", async ({ request }) => {
  expect((await request.get("/restaurants/region/unknown")).status()).toBe(404);
  expect((await request.get("/restaurants/unknown-restaurant")).status()).toBe(404);
});

test("지역부터 고르고 부산은 확인된 조회수 내림차순으로 탐색한다", async ({ page }, info) => {
  await page.goto("/restaurants");
  const regionNav = page.getByRole("navigation", { name: "음식점 지역" });
  await expect(regionNav.getByRole("link")).toHaveCount(restaurantRegions.length);
  for (const { id, name } of restaurantRegions) {
    const count = catalog.restaurants.filter(({ region }) => region === id).length;
    await expect(regionNav.getByRole("link", { name: new RegExp(`^${name} ${count}곳 `) })).toBeVisible();
  }
  await expect(page.getByRole("region", { name: "확인된 음식점" })).toHaveCount(0);
  for (const { name } of restaurantKinds) {
    await expect(page.getByRole("region", { name, exact: true }).getByRole("listitem")).toHaveCount(4);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: `test-results/restaurants-region-picker-${info.project.name}.png` });

  const search = page.getByRole("searchbox", { name: "음식점 이름이나 메뉴로 검색" });
  await search.fill("성심당");
  await expect(page.getByRole("heading", { name: "성심당 본점" })).toBeVisible();
  await expect(search).toBeFocused();
  await search.clear();
  await expect(page.getByRole("region", { name: "확인된 음식점" })).toHaveCount(0);
  await expect(regionNav.getByRole("link")).toHaveCount(restaurantRegions.length);

  await chooseRegion(page, "부산");
  const views = page.getByRole("region", { name: "비짓부산 조회수 순위" });
  const expected = catalog.restaurants.filter(({ region, portalViews }) => region === "busan" && portalViews)
    .sort((a, b) => b.portalViews!.count - a.portalViews!.count);
  expect(expected.length).toBeGreaterThanOrEqual(16);
  await expect(views.getByRole("heading", { level: 3 })).toHaveText(expected.map(({ name }) => name));
  await expect(views.getByRole("listitem").first().getByText("1위", { exact: true })).toBeVisible();
  await expect(views.getByRole("listitem").nth(1).getByText("2위", { exact: true })).toBeVisible();
  await expect(views.getByRole("listitem").first()).toContainText(`비짓부산 조회 ${expected[0].portalViews!.count.toLocaleString("ko-KR")}회`);
  await expect(views.getByText(/소개 페이지 누적 조회/)).toBeVisible();
  await page.screenshot({ path: `test-results/restaurants-busan-popularity-${info.project.name}.png` });

  await page.getByRole("button", { name: `전체 목록 ${catalog.restaurants.filter(({ region }) => region === "busan").length}곳`, exact: true }).click();
  await expect(page.getByRole("link", { name: /춘하추동밀면/ })).toContainText("물밀면");
  await expect(page.getByText("조회수 미확인", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/mode=all$/);
  await page.reload();
  await expect(page.getByRole("button", { name: `전체 목록 ${catalog.restaurants.filter(({ region }) => region === "busan").length}곳`, exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "조회수순", exact: true }).click();
  await expect(views.getByRole("listitem")).toHaveCount(expected.length);
  await search.fill(expected[1].name);
  await expect(page.getByRole("link", { name: new RegExp(expected[1].name) }).getByText("2위", { exact: true })).toBeVisible();
  await search.clear();

  await chooseRegion(page, "인천");
  const incheon = page.getByRole("region", { name: "인천투어 조회수 순위" });
  await expect(incheon.getByRole("listitem")).toHaveCount(8);
  await expect(incheon.getByRole("listitem").first()).toContainText(/1위.*신포닭강정 본점.*인천투어 조회/);
  await expect(incheon.getByText(/비짓부산 조회/)).toHaveCount(0);
  await page.screenshot({ path: `test-results/restaurants-incheon-popularity-${info.project.name}.png` });
});

test("확대된 지역을 모두 탐색할 수 있고 대전 음식점 메뉴와 사진 출처가 보인다", async ({ page }, info) => {
  await page.goto("/restaurants");
  const rows = page.getByRole("region", { name: "확인된 음식점" }).getByRole("listitem");
  await page.getByRole("button", { name: "전체 음식점 보기" }).click();
  await expect(rows).toHaveCount(catalog.restaurants.length);
  await expect(rows.first().getByRole("heading")).toHaveText("해운대암소갈비집");

  for (const { id, name } of restaurantRegions) {
    await chooseRegion(page, name);
    await expect(page.getByRole("heading", { name: `${name} 음식점`, level: 1 })).toBeVisible();
    if (id === "busan" || id === "incheon") await page.getByRole("button", { name: /^전체 목록 / }).click();
    await expect(rows).toHaveCount(catalog.restaurants.filter(({ region }) => region === id).length);
  }

  await chooseRegion(page, "광주");
  await expect(rows.getByRole("link", { name: /꽃돌게장/ })).toHaveCount(0);
  await page.screenshot({ path: `test-results/restaurants-gwangju-${info.project.name}.png` });
  await rows.getByRole("link", { name: /송정떡갈비 1호점/ }).click();
  await expect(page.getByRole("heading", { name: "송정떡갈비 1호점", level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "확인된 메뉴" }).getByText("떡갈비", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /카카오맵/ })).toHaveAttribute("href", `https://map.kakao.com/link/search/${encodeURIComponent("전남광주통합특별시 광산구 광산로29번길 1")}`);
  await page.goBack();

  await chooseRegion(page, "대전");
  await expect(page.getByRole("link", { name: /^월간 검색량 순위/ })).toBeVisible();
  const restaurant = rows.getByRole("link", { name: /성심당 본점/ });
  const thumbnail = restaurant.locator("img");
  await thumbnail.scrollIntoViewIfNeeded();
  await expect.poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(960);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: `test-results/restaurants-expanded-regions-${info.project.name}.png`, fullPage: true });
  await restaurant.click();
  await expect(page.getByRole("heading", { name: "성심당 본점", level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "확인된 메뉴" }).getByText("튀김소보로", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /CC BY-SA 4\.0/ })).toHaveAttribute("href", "https://creativecommons.org/licenses/by-sa/4.0/");
});

test("두 탭과 상세 사이에서 검색·지역·스크롤을 복원한다", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const tabs = page.getByRole("navigation", { name: "서비스 탐색" });
  const foodTab = tabs.getByRole("link", { name: "음식", exact: true });
  const restaurantsTab = tabs.getByRole("link", { name: "음식점", exact: true });
  const openSearch = page.getByRole("button", { name: "음식 검색 열기" });
  const foodSearch = page.getByRole("searchbox", { name: "음식 이름이나 재료로 검색" });
  if (await openSearch.isVisible()) await openSearch.click();
  // 느린 CI에서는 하이드레이션 전에 입력한 값이 지워질 수 있어, 검색이 주소에 남을 때까지 다시 입력한다.
  await expect(async () => {
    await foodSearch.fill("새우");
    await foodSearch.press("Enter");
    await expect(page).toHaveURL(/q=%EC%83%88%EC%9A%B0/i, { timeout: 1000 });
  }).toPass();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  // 검색 후 부드러운 이동이 끝난 위치를 기준으로 삼는다.
  const filters = page.getByRole("region", { name: "필터 설정" });
  await expect.poll(() => filters.evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(67);
  const foodY = await page.evaluate(() => scrollY);
  await restaurantsTab.click();
  await chooseRegion(page, "부산");
  await page.screenshot({ path: `test-results/restaurants-explore-${info.project.name}.png` });
  if (info.project.name === "mobile") {
    const viewport = page.viewportSize()!;
    await page.setViewportSize({ width: 320, height: 568 });
    const first = page.getByRole("region", { name: "비짓부산 조회수 순위" }).getByRole("listitem").first();
    expect((await first.boundingBox())!.y).toBeLessThan(355);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: "test-results/restaurants-explore-320.png" });
    await page.setViewportSize(viewport);
  }
  const restaurantSearch = page.getByRole("searchbox", { name: "음식점 이름이나 메뉴로 검색" });
  await restaurantSearch.fill("해운대암소갈비");
  const galbi = page.getByRole("link", { name: /해운대암소갈비집/ });
  await expect(galbi).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("1곳");
  await galbi.click();
  await expect(page).toHaveURL(/\/restaurants\/haeundae-amsogalbijip\/?$/);
  await page.goBack();
  await expect(restaurantSearch).toHaveValue("해운대암소갈비");
  await galbi.click();
  await page.getByRole("link", { name: "음식점 목록", exact: true }).click();
  await expect(restaurantSearch).toHaveValue("해운대암소갈비");
  await expect(page.getByRole("heading", { name: "부산 음식점", exact: true })).toBeVisible();
  await foodTab.click();
  await expect(foodSearch).toHaveValue("새우");
  await expect.poll(() => page.evaluate((y) => Math.abs(scrollY - y), foodY)).toBeLessThanOrEqual(2);
  await restaurantsTab.click();
  await expect(restaurantSearch).toHaveValue("해운대암소갈비");
  await restaurantSearch.fill("없는 메뉴 이름");
  await expect(page.getByRole("status")).toHaveText("0곳");
  await page.getByRole("button", { name: "검색 지우기" }).click();
  await expect(restaurantSearch).toHaveValue("");
  await page.getByRole("button", { name: /^전체 목록 / }).click();
  await page.evaluate(() => scrollTo(0, 360));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(360);
  await foodTab.click();
  await restaurantsTab.click();
  await expect(restaurantSearch).toHaveValue("");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(360);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const milmyeon = page.getByRole("link", { name: /춘하추동밀면/ });
  await milmyeon.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const restaurantY = await page.evaluate(() => scrollY);
  expect(restaurantY).toBeGreaterThan(0);
  await milmyeon.click();
  await page.getByRole("link", { name: "음식점 목록", exact: true }).click();
  await expect(page).toHaveURL(/mode=all$/);
  await expect.poll(() => page.evaluate((y) => Math.abs(scrollY - y), restaurantY)).toBeLessThanOrEqual(2);
});

test("상세에서 인기 메뉴·메뉴·지도 바로가기와 지점 좌표를 확인한다", async ({ page }) => {
  await page.goto("/restaurants/sungsimdang-main");
  const shortcuts = page.getByRole("navigation", { name: "음식점 상세 바로가기" });
  await shortcuts.getByRole("link", { name: "인기 메뉴", exact: true }).click();
  await expect(page).toHaveURL(/#popular-menu$/);
  await expect(page.getByRole("list", { name: "확인된 인기 메뉴" }).getByRole("listitem")).toHaveText(["튀김소보로", "부추빵"]);
  await shortcuts.getByRole("link", { name: "메뉴", exact: true }).click();
  await expect(page).toHaveURL(/#restaurant-menu$/);
  await expect(page.getByRole("region", { name: "확인된 메뉴" }).getByRole("listitem")).toHaveCount(2);
  await shortcuts.getByRole("link", { name: "지도", exact: true }).click();
  await expect(page).toHaveURL(/#restaurant-map$/);
  const map = page.getByRole("region", { name: "지점 지도" });
  await expect(map.getByText("대전광역시 중구 대종로480번길 15")).toBeVisible();
  await expect(map.getByTitle("성심당 본점 위치 지도")).toHaveAttribute("src", /^https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?.*&marker=36\.3276839%2C127\.4274398$/);
  await expect(map.getByRole("link", { name: /위치 출처/ })).toHaveAttribute("href", /^https:\/\/english\.visitkorea\.or\.kr\//);
  await expect(map.frameLocator("iframe").getByRole("region", { name: "지도" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.goto("/restaurants/bongpiyang-bangi");
  await expect(map.getByTitle("봉피양 방이본관 위치 지도")).toHaveAttribute("src", /&marker=37\.51001%2C127\.126209$/);
  await expect(map.getByRole("link", { name: /카카오맵에서 보기/ })).toHaveAttribute(
    "href", `https://map.kakao.com/link/search/${encodeURIComponent("서울 송파구 양재대로71길 1-4")}`,
  );

  // 좌표가 없는 지점이 새로 생기면 빈 지도 없이 주소와 카카오맵 링크만 보여야 한다
  const unmapped = catalog.restaurants.find(({ location }) => !location);
  if (unmapped) {
    await page.goto(`/restaurants/${unmapped.slug}`);
    await expect(map.getByRole("link", { name: /카카오맵에서 보기/ })).toBeVisible();
    await expect(map.locator("iframe")).toHaveCount(0);
  }
});

test("등록된 음식점 각각의 정적 상세에 지점과 주소가 있다", async ({ request }) => {
  for (const { slug, name, address } of catalog.restaurants) {
    const response = await request.get(`/restaurants/${slug}`);
    expect(response.ok(), slug).toBe(true);
    const html = await response.text();
    expect(html, slug).toContain(name);
    expect(html, slug).toContain(address);
  }
});

test("음식점·지역·안내 페이지마다 고유 설명과 공유 미리보기(og) 태그가 있다", async ({ request }) => {
  const meta = async (path: string) => {
    const html = await (await request.get(path)).text();
    const pick = (attr: string, key: string) => html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1];
    return { description: pick("name", "description"), title: pick("property", "og:title"), url: pick("property", "og:url"), image: pick("property", "og:image") };
  };
  const seoulCount = catalog.restaurants.filter((restaurant) => restaurant.region === "seoul").length;
  expect(await meta("/restaurants/bongpiyang-bangi")).toMatchObject({
    title: "봉피양 방이본관 메뉴와 위치", url: "https://vviralfood.com/restaurants/bongpiyang-bangi", image: "https://vviralfood.com/restaurant-photos/bongpiyang-bangi.jpg",
  });
  const html = await (await request.get("/restaurants/bonjeon-gukbap")).text();
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  expect(ld[0]).toMatchObject({ "@type": "Restaurant", name: "본전돼지국밥", geo: { latitude: 35.11661, longitude: 129.0414 }, address: { addressRegion: "부산" } });
  expect(ld[1].itemListElement.at(-1)).toMatchObject({ position: 4, name: "본전돼지국밥", item: "https://vviralfood.com/restaurants/bonjeon-gukbap" });
  const noPhoto = catalog.restaurants.find((restaurant) => !restaurant.photo)!;
  expect((await meta(`/restaurants/${noPhoto.slug}`)).image).toBe("https://vviralfood.com/brand/vviralfood-logo-528.png");
  expect(await meta("/restaurants/region/seoul")).toMatchObject({ title: "서울 음식점", description: `서울 음식점 ${seoulCount}곳의 대표 메뉴, 가격, 위치를 확인하세요.` });
  expect((await meta("/restaurants")).description).toBe(`전국 ${restaurantRegions.length}개 지역의 음식점을 둘러보고 지점별 대표 메뉴, 가격, 위치를 확인하세요.`);
  const general = (await meta("/")).description;
  for (const path of ["/about", "/privacy", "/terms"]) {
    const page = await meta(path);
    expect(page.description, path).not.toBe(general);
    expect(page.url, path).toBe(`https://vviralfood.com${path}`);
    expect(page.image, path).toBe("https://vviralfood.com/brand/vviralfood-logo-528.png");
  }
});

test("지도판에서 지역 사진을 미리 보고 음식 종류로 목록을 좁힌다", async ({ page }, info) => {
  await page.goto("/restaurants");
  const nav = page.getByRole("navigation", { name: "음식점 지역" });
  if (info.project.name === "desktop") {
    const preview = page.locator("main a:has(img)").first();
    await expect(preview).toContainText("전남");
    await nav.getByRole("link", { name: /^제주 / }).hover();
    await expect(preview).toContainText("제주");
    await nav.getByRole("link", { name: /^부산 / }).focus();
    await expect(preview).toContainText("부산");
  }
  const seafood = catalog.restaurants.filter(({ category }) => restaurantKind(category) === "seafood");
  await page.getByRole("button", { name: `해산물 ${seafood.length}곳 모두 보기` }).click();
  await expect(page).toHaveURL(/\/restaurants\/?\?kind=seafood$/);
  await expect(page.getByRole("status")).toHaveText(`${seafood.length}곳`);
  const kinds = page.getByRole("group", { name: "음식 종류" });
  await expect(kinds.getByRole("button", { name: /^해산물 / })).toHaveAttribute("aria-pressed", "true");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // 고른 종류는 지역을 옮기거나 새로 불러와도 유지된다.
  await chooseRegion(page, "제주");
  await expect(page).toHaveURL(/\/restaurants\/region\/jeju\/?\?kind=seafood$/);
  const jeju = seafood.filter(({ region }) => region === "jeju");
  await expect(page.getByRole("status")).toHaveText(`${jeju.length}곳`);
  await page.reload();
  await expect(page.getByRole("status")).toHaveText(`${jeju.length}곳`);
  await page.getByRole("searchbox", { name: "음식점 이름이나 메뉴로 검색" }).fill("흑돼지");
  await expect(page.getByText("조건에 맞는 음식점이 없어요.")).toBeVisible();
  await page.getByRole("button", { name: "모든 음식 종류 보기" }).click();
  await expect(page.getByRole("link", { name: /바다풍경 정육식당/ })).toBeVisible();
  await page.getByRole("searchbox", { name: "음식점 이름이나 메뉴로 검색" }).clear();
  await expect(page).toHaveURL(/\/restaurants\/region\/jeju\/?$/);

  await page.goto("/restaurants?mode=all");
  await page.getByRole("button", { name: "지역 지도 보기" }).click();
  await expect(nav.getByRole("link")).toHaveCount(restaurantRegions.length);
  await expect(page).toHaveURL(/\/restaurants\/?$/);
});

test("관광공사 사진은 자르지 않고 보여 주며 상세 위쪽에 출처와 이용 조건을 둔다", async ({ page }, info) => {
  await page.goto("/restaurants/daeheungsikdang");
  const photo = page.getByRole("img", { name: "대흥식당의 놋그릇에 담은 육회비빔밥" });
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  expect(await photo.evaluate((image) => getComputedStyle(image).objectFit)).toBe("contain");
  const figure = page.getByRole("figure");
  await expect(figure.getByRole("link", { name: /한국관광공사 TourAPI · 대흥식당.*사진 출처/ })).toHaveAttribute("href", /^https:\/\/www\.data\.go\.kr\//);
  await expect(figure.getByRole("link", { name: /공공누리 제3유형/ })).toHaveAttribute("href", "https://www.kogl.or.kr/info/licenseType3.do");
  expect((await photo.boundingBox())!.y).toBeLessThan(400);
  const nearby = page.getByRole("region", { name: "전남의 다른 음식점" });
  await expect(nearby.getByRole("listitem")).toHaveCount(4);
  await expect(nearby.getByRole("link", { name: /대흥식당/ })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/restaurants-tour-photo-${info.project.name}.png`, fullPage: true });
});
