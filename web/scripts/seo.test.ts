import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { recipeJson, restaurantJson, safeJson } from "../src/data/seo.ts";
import type { Restaurant } from "../src/data/restaurants.ts";
import { seedFoods } from "../src/data/seed-foods.ts";

test("구조화 정보는 실제 레시피에만 실제 수량·시간·단계·공개일을 넣는다", () => {
  const food = seedFoods[0];
  const value = recipeJson(food, "/food.webp")!;
  assert.equal(value["@type"], "Recipe");
  assert.equal(value.recipeInstructions.length, food.steps.length);
  assert.equal(value.image?.[0], "https://vviralfood.com/food.webp");
  assert.equal("aggregateRating" in value, false);
  assert.equal("datePublished" in value, false);
  assert.equal(value.totalTime, undefined, "별도 굳히기 시간이 있는 레시피의 전체 시간을 조리 시간으로 꾸미지 않는다");
  assert.equal(recipeJson({ ...food, kind: "product" }), null);
  assert.equal(recipeJson({ ...food, kind: "discovery" }), null);
  assert.equal(safeJson({ name: "</script><script>" }).includes("<"), false);
});

test("검색 서비스 소유확인 주소는 원본 HTML을 직접 제공하도록 설정한다", () => {
  // 구글은 계정마다 파일이 달라 2개를 둔다(2026-12-10 팀장 개인 계정 추가).
  const files = [
    ["naver", "naverb5eb1dae2d757cd736e55ac238e25752.html"],
    ["google", "google5d63792eef54147b.html"],
    ["google", "google43464aaa8eab071b.html"],
  ];
  const redirects = readFileSync(new URL("../public/_redirects", import.meta.url), "utf8").split(/\r?\n/);

  for (const [service, filename] of files) {
    const file = readFileSync(new URL(`../public/${filename}`, import.meta.url), "utf8");
    assert.equal(file.trim(), `${service}-site-verification: ${filename}`);
    assert.ok(redirects.includes(`/${filename} /${filename.slice(0, -5)} 200`));
  }
});

test("음식점 구조화 정보: 주소·좌표·메뉴 가격·사진·이동 경로를 화면 값 그대로 넣고 없는 값은 뺀다", () => {
  const base: Restaurant = {
    slug: "a-house", name: "가게", region: "busan", district: "중구", category: "국밥", address: "부산 중구 광복로 1", checkedAt: "2026-12-03",
    menus: [{ name: "국밥", highlight: "대표", price: 9000, portion: "1인분" }, { name: "수육" }], sources: [{ title: "출처", url: "https://example.com" }],
  };
  const [place, crumbs] = JSON.parse(safeJson(restaurantJson(base)));
  assert.equal(place["@type"], "Restaurant");
  assert.equal(place.url, "https://vviralfood.com/restaurants/a-house");
  assert.deepEqual(place.address, { "@type": "PostalAddress", streetAddress: "부산 중구 광복로 1", addressRegion: "부산", addressCountry: "KR" });
  assert.equal(place.geo, undefined);
  assert.equal(place.image, undefined);
  assert.deepEqual(place.hasMenu.hasMenuItem, [
    { "@type": "MenuItem", name: "국밥", description: "1인분", offers: { "@type": "Offer", price: 9000, priceCurrency: "KRW" } },
    { "@type": "MenuItem", name: "수육" },
  ]);
  assert.deepEqual(crumbs.itemListElement.map((item: { position: number; name: string; item: string }) => [item.position, item.name, item.item]), [
    [1, "vviralfood", "https://vviralfood.com/"], [2, "음식점", "https://vviralfood.com/restaurants"],
    [3, "부산 음식점", "https://vviralfood.com/restaurants/region/busan"], [4, "가게", "https://vviralfood.com/restaurants/a-house"],
  ]);
  const full = restaurantJson({ ...base, location: { latitude: 35.1, longitude: 129.03, source: { title: "지도", url: "https://example.com/map" } },
    photo: { alt: "국밥", width: 10, height: 10, source: { title: "s", url: "https://example.com/s" }, license: { title: "CC0", url: "https://example.com/l" } } })[0];
  assert.deepEqual("geo" in full && full.geo, { "@type": "GeoCoordinates", latitude: 35.1, longitude: 129.03 });
  assert.deepEqual("image" in full && full.image, ["https://vviralfood.com/restaurant-photos/a-house.jpg"]);
});
