import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { restaurantRegions, type Restaurant } from "../src/data/restaurants";

const catalog = JSON.parse(readFileSync(new URL("../src/data/restaurants.json", import.meta.url), "utf8")) as { restaurants: Restaurant[] };

test("음식점 탭에서 지역을 고르고 대표 메뉴·가격·지도·출처를 확인한다", async ({ page }, info) => {
  await page.goto("/");
  const tabs = page.getByRole("navigation", { name: "서비스 탐색" });
  await expect(tabs.getByRole("link", { name: "음식", exact: true })).toHaveAttribute("aria-current", "true");
  await tabs.getByRole("link", { name: "음식점", exact: true }).click();
  await expect(page).toHaveURL(/\/restaurants\/?$/);
  await expect(tabs.getByRole("link", { name: "음식점", exact: true })).toHaveAttribute("aria-current", "true");
  const regions = page.getByRole("navigation", { name: "음식점 지역" });
  await regions.getByRole("link", { name: "서울", exact: true }).click();
  await expect(page.getByRole("heading", { name: "서울 음식점", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "명동교자 본점" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "해운대암소갈비집" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "확인된 음식점" }).getByRole("listitem")).toHaveCount(
    catalog.restaurants.filter(({ region }) => region === "seoul").length,
  );
  await expect(page.getByRole("link", { name: /봉피양 방이본관/ })).toContainText("평양냉면");
  await page.screenshot({ path: `test-results/restaurants-seoul-list-${info.project.name}.png`, fullPage: true });
  await regions.getByRole("link", { name: "부산", exact: true }).click();
  await expect(page).toHaveURL(/\/restaurants\/region\/busan\/?$/);
  await expect(regions.getByRole("link", { name: "부산", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "확인된 음식점" })).toBeVisible();
  await expect(page.getByRole("region", { name: "확인된 음식점" }).getByRole("listitem")).toHaveCount(
    catalog.restaurants.filter(({ region }) => region === "busan").length,
  );
  await expect(page.getByRole("link", { name: /춘하추동밀면/ })).toContainText("물밀면");
  await expect(page.getByRole("button", { name: "급상승순" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /월간 음식점 검색량 순위/ })).toHaveAttribute("href", "https://korean.visitkorea.or.kr/main/area_chart.do");
  await expect(page.getByRole("button", { name: "검색량순" })).toHaveCount(0);
  const thumbnail = page.getByRole("link", { name: /신창국밥 본점/ }).locator("img");
  await thumbnail.scrollIntoViewIfNeeded();
  await expect.poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(960);
  await expect(page.getByRole("link", { name: /해운대암소갈비집/ }).locator("img")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "명동교자 본점" })).toHaveCount(0);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({ path: `test-results/restaurants-list-${info.project.name}.png`, fullPage: true });

  await page.getByRole("link", { name: /해운대암소갈비집/ }).click();
  await expect(page).toHaveURL(/\/restaurants\/haeundae-amsogalbijip\/?$/);
  await expect(page.getByRole("heading", { name: "해운대암소갈비집", level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "대표 메뉴" }).getByText("생갈비", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "확인된 메뉴" }).getByText("63,000원", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /카카오맵에서 보기/ })).toHaveAttribute(
    "href", `https://map.kakao.com/link/search/${encodeURIComponent("부산 해운대구 해운대해변로 333")}`,
  );
  await expect(page.getByRole("link", { name: /해운대암소갈비집 공식 메뉴/ })).toHaveAttribute("href", "https://www.haeundaegalbi.com/galbi");
  await expect(page.getByRole("region", { name: "확인 날짜와 출처" }).locator("time")).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}$/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/restaurants-detail-${info.project.name}.png`, fullPage: true });

  await page.goBack();
  await expect(page.getByRole("heading", { name: "부산 음식점", exact: true })).toBeVisible();
  await page.getByRole("link", { name: /신창국밥 본점/ }).click();
  const featured = page.getByRole("region", { name: "인기·대표 메뉴" });
  await expect(featured.getByRole("listitem").filter({ hasText: "이북식 순대" })).toContainText("인기");
  await expect(page.getByRole("region", { name: "확인된 메뉴" }).getByText(/\d원/)).toHaveCount(0);
  const photo = page.getByRole("img", { name: "신창국밥 본점의 파란 간판과 입구" });
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(960);
  await expect(page.getByRole("link", { name: /부산광역시 서구청.*사진 출처/ })).toHaveAttribute("href", /^https:\/\/www\.bsseogu\.go\.kr\//);
  await expect(page.getByRole("link", { name: /공공누리 제3유형/ })).toHaveAttribute("href", "https://www.kogl.or.kr/info/licenseType3.do");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/restaurants-photo-detail-${info.project.name}.png`, fullPage: true });
  await page.getByRole("link", { name: "부산 음식점", exact: true }).click();
  await expect(page).toHaveURL(/\/restaurants\/region\/busan\/?$/);
});

test("없는 지역·음식점은 정적 상세를 만들지 않는다", async ({ request }) => {
  expect((await request.get("/restaurants/region/unknown")).status()).toBe(404);
  expect((await request.get("/restaurants/unknown-restaurant")).status()).toBe(404);
});

test("확대된 지역을 모두 탐색할 수 있고 대전 음식점 메뉴와 사진 출처가 보인다", async ({ page }, info) => {
  await page.goto("/restaurants");
  const navigation = page.getByRole("navigation", { name: "음식점 지역" });
  const rows = page.getByRole("region", { name: "확인된 음식점" }).getByRole("listitem");
  await expect(rows).toHaveCount(catalog.restaurants.length);
  await expect(navigation.getByRole("link")).toHaveCount(restaurantRegions.length + 1);

  for (const { id, name } of restaurantRegions) {
    const region = navigation.getByRole("link", { name, exact: true });
    await region.click();
    await expect(page.getByRole("heading", { name: `${name} 음식점`, level: 1 })).toBeVisible();
    await expect(region).toHaveAttribute("aria-current", "page");
    await expect(rows).toHaveCount(catalog.restaurants.filter(({ region }) => region === id).length);
  }

  await navigation.getByRole("link", { name: "대전", exact: true }).click();
  await expect(page.getByRole("link", { name: /월간 음식점 검색량 순위/ })).toBeVisible();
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

test("등록된 음식점 각각의 정적 상세에 지점과 주소가 있다", async ({ request }) => {
  for (const { slug, name, address } of catalog.restaurants) {
    const response = await request.get(`/restaurants/${slug}`);
    expect(response.ok(), slug).toBe(true);
    const html = await response.text();
    expect(html, slug).toContain(name);
    expect(html, slug).toContain(address);
  }
});
