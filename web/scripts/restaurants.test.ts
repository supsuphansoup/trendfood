import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";
import { publicationDate } from "../src/data/content.ts";
import { menuBoardNames, parseRestaurants, pickWithPhotos, restaurantKind, restaurantKinds, restaurantListings, restaurantMapTiles, restaurantMapEmbedUrl, restaurantMapUrl, restaurantPhotoPath, restaurantRegions, type RestaurantRanking } from "../src/data/restaurants.ts";

const snapshot: unknown = JSON.parse(readFileSync(new URL("../src/data/restaurants.json", import.meta.url), "utf8"));
const today = publicationDate(new Date());

const ranking: RestaurantRanking = {
  region: "seoul",
  kind: "popular",
  from: "2026-11-01",
  through: "2026-11-30",
  metric: "테스트 목적지 검색 건수",
  source: { title: "단위 테스트 출처", url: "https://example.com/ranking" },
  entries: [
    { slug: "myeongdong-kyoja", rank: 4 },
    { slug: "hadongkwan-myeongdong", rank: 2 },
  ],
};

test("공개 음식점 목록은 지역을 나누고 집계가 없을 때 순위를 만들지 않는다", () => {
  const catalog = parseRestaurants(snapshot, today);
  const seoul = restaurantListings({ ...catalog, rankings: [] }, "seoul");
  assert.ok(seoul.restaurants.length >= 8);
  assert.ok(seoul.restaurants.some(({ slug }) => slug === "myeongdong-kyoja"));
  assert.ok(seoul.restaurants.every(({ region }) => region === "seoul"));
  assert.deepEqual(seoul.rankings, []);
  const busan = restaurantListings(catalog, "busan");
  assert.ok(busan.restaurants.length >= 8);
  assert.ok(busan.restaurants.some(({ menus }) => menus.some(({ highlight }) => highlight === "인기")));
});

test("지역 순위는 원본 등수·기간을 보존하고 전체나 다른 지역으로 섞이지 않는다", () => {
  const base = parseRestaurants(snapshot, today);
  const rising: RestaurantRanking = { ...ranking, kind: "rising", entries: [{ slug: "myeongdong-kyoja", rank: 1 }] };
  const catalog = parseRestaurants({ ...base, rankings: [ranking, rising] }, today);
  const [popular, recent] = restaurantListings(catalog, "seoul").rankings;
  assert.deepEqual(popular.rows.map(({ restaurant, rank }) => [restaurant.slug, rank]), [
    ["hadongkwan-myeongdong", 2], ["myeongdong-kyoja", 4],
  ]);
  assert.deepEqual([popular.from, popular.through, popular.source], [ranking.from, ranking.through, ranking.source]);
  assert.deepEqual(recent.rows.map(({ rank }) => rank), [1]);
  assert.deepEqual(restaurantListings(catalog).rankings, []);
  assert.deepEqual(restaurantListings(catalog, "busan").rankings, []);
});

test("포털 조회수는 지역마다 내림차순이며 같은 수는 공동 등수로 보여 준다", () => {
  const catalog = parseRestaurants(snapshot, today);
  const busan = catalog.restaurants.filter(({ region }) => region === "busan");
  const sample = busan.find(({ portalViews }) => portalViews)!.portalViews!;
  const counts = [undefined, 0, undefined, 100, 1000, 100];
  const restaurants = busan.slice(0, counts.length).map((restaurant, index) => ({
    ...restaurant,
    photo: undefined,
    portalViews: counts[index] === undefined ? undefined : { ...sample, count: counts[index] },
  }));
  const fixture = parseRestaurants({ restaurants, rankings: [] }, today);
  for (const region of [undefined, "busan"] as const) {
    const listings = restaurantListings(fixture, region);
    assert.deepEqual(listings.restaurants.map(({ slug }) => slug), [4, 3, 5, 1, 0, 2].map((index) => restaurants[index].slug));
    assert.deepEqual(listings.rankings, []);
    assert.deepEqual(Object.values(listings.viewRanks), region ? [1, 2, 2, 4] : []);
  }

  const incheon = catalog.restaurants.find(({ region, portalViews }) => region === "incheon" && portalViews)!;
  const mixed = parseRestaurants({ restaurants: [incheon, ...restaurants], rankings: [] }, today);
  const national = restaurantListings(mixed);
  assert.equal(national.restaurants[0].region, "busan");
  assert.deepEqual(national.viewRanks, {});
  assert.equal(restaurantListings(mixed, "incheon").viewRanks[incheon.slug], 1);
  assert.throws(() => parseRestaurants({ restaurants: [{ ...incheon, portalViews: sample }], rankings: [] }, today), /소개 페이지 조회수/);

  for (const portalViews of [
    { ...sample, count: -1 },
    { ...sample, count: 1.5 },
    { ...sample, checkedAt: "2099-01-01" },
    { ...sample, source: { ...sample.source, url: "https://example.com/views" } },
  ]) {
    assert.throws(() => parseRestaurants({ restaurants: [{ ...busan[0], portalViews }], rankings: [] }, today), /소개 페이지 조회수/);
  }
});

test("17개 지역에 17곳 이상씩 모두 313곳 이상을 제공하고 같은 공식 주소명을 쓰는 광주와 전남을 구분한다", () => {
  const catalog = parseRestaurants(snapshot, today);
  assert.equal(restaurantRegions.length, 17);
  for (const { id } of restaurantRegions) {
    const { restaurants } = restaurantListings(catalog, id);
    assert.ok(restaurants.length >= 17, id);
    assert.ok(restaurants.every(({ region }) => region === id), id);
  }
  assert.ok(catalog.restaurants.length >= 313);

  const restaurant = catalog.restaurants.find(({ slug }) => slug === "kkotdol-gejang")!;
  for (const address of ["전라남도 여수시 봉산2로 36", "전남광주통합특별시 순천시 봉산2로 36"]) {
    assert.throws(() => parseRestaurants({ restaurants: [{ ...restaurant, address }], rankings: [] }, today), /지역·주소/);
  }
  const gwangju = catalog.restaurants.find(({ slug }) => slug === "songjeong-tteokgalbi-1")!;
  assert.throws(() => parseRestaurants({ restaurants: [{ ...gwangju, region: "jeonnam" }], rankings: [] }, today), /지역·주소/);
  assert.throws(() => parseRestaurants({ restaurants: [{ ...restaurant, region: "gwangju" }], rankings: [] }, today), /지역·주소/);
});

test("다른 지역·없는 지점·중복 등수와 집계 기간·출처 오류를 차단한다", () => {
  const base = parseRestaurants(snapshot, today);
  for (const entries of [
    [{ slug: "shinchang-gukbap", rank: 1 }],
    [{ slug: "missing-restaurant", rank: 1 }],
    ranking.entries.map((entry) => ({ ...entry, rank: 1 })),
  ]) {
    assert.throws(() => parseRestaurants({ ...base, rankings: [{ ...ranking, entries }] }, today), /같은 지역의 지점과 원본 등수/);
  }
  assert.throws(() => parseRestaurants({ ...base, rankings: [{ ...ranking, from: "2026-12-01" }] }, today), /집계 기간/);
  assert.throws(() => parseRestaurants({ ...base, rankings: [{ ...ranking, source: { ...ranking.source, url: "file:///ranking" } }] }, today), /출처/);
});

test("지도 링크는 확인한 지점 주소를 한 번 인코딩한다", () => {
  const address = "부산 서구 보수대로 53";
  const url = new URL(restaurantMapUrl(address));
  assert.equal(url.origin, "https://map.kakao.com");
  assert.equal(decodeURIComponent(url.pathname), `/link/search/${address}`);
});

test("상세 지도는 출처가 확인된 좌표에 핀을 놓고 잘못된 위경도와 출처를 차단한다", () => {
  const catalog = parseRestaurants(snapshot, today);
  const restaurant = catalog.restaurants.find(({ slug }) => slug === "sungsimdang-main")!;
  const { location } = restaurant;
  assert.ok(location);
  const { latitude, longitude, source } = location;
  const url = new URL(restaurantMapEmbedUrl(location));
  assert.equal(url.origin, "https://www.openstreetmap.org");
  assert.equal(url.pathname, "/export/embed.html");
  assert.equal(url.searchParams.get("marker"), `${latitude},${longitude}`);
  const [west, south, east, north] = url.searchParams.get("bbox")!.split(",").map(Number);
  assert.ok(west < longitude && longitude < east && south < latitude && latitude < north);

  for (const invalid of [
    { ...location, latitude: NaN },
    { ...location, longitude: 0 },
    { ...location, latitude: longitude, longitude: latitude },
    { ...location, source: undefined },
    { ...location, source: { ...source, url: "http://example.com/location" } },
  ]) {
    assert.throws(() => parseRestaurants({ restaurants: [{ ...restaurant, location: invalid }], rankings: [] }, today), /국내 지점 좌표와 지도 출처/);
  }
  const withoutLocation = parseRestaurants({ restaurants: [{ ...restaurant, location: undefined }], rankings: [] }, today);
  assert.equal(withoutLocation.restaurants[0].location, undefined);
});

test("음식점 사진은 로컬 JPEG와 설명·실제 크기·출처·이용 조건을 함께 등록한다", async () => {
  const base = parseRestaurants(snapshot, today);
  const restaurantsWithPhotos = base.restaurants.filter(({ photo }) => photo);
  assert.ok(restaurantsWithPhotos.length > 0);
  for (const { slug, photo } of restaurantsWithPhotos) {
    const file = readFileSync(new URL(`../public${restaurantPhotoPath(slug)}`, import.meta.url));
    assert.equal(file.readUInt16BE(0), 0xffd8);
    const { width, height } = await sharp(file).metadata();
    assert.deepEqual([width, height], [photo!.width, photo!.height], slug);
    // 변경 금지(제3유형) 사진은 받은 파일 그대로 쓰므로 편집 내용이 있으면 안 된다.
    if (photo!.license.title === "공공누리 제3유형") assert.equal(photo!.changes, undefined, slug);
  }

  const [restaurant] = restaurantsWithPhotos;
  const photo = restaurant.photo!;
  assert.throws(() => parseRestaurants({ restaurants: [{ ...restaurant, photo: { ...photo, food: false } }], rankings: [] }, today), /사진 설명·크기·출처·이용 조건/);
  for (const invalid of [
    { ...photo, alt: "" },
    { ...photo, width: 0 },
    { ...photo, source: undefined },
    { ...photo, license: { ...photo.license, url: "http://example.com/license" } },
  ]) {
    assert.throws(() => parseRestaurants({ restaurants: [{ ...restaurant, photo: invalid }], rankings: [] }, today), /사진 설명·크기·출처·이용 조건/);
  }
});

test("모든 업종은 음식 종류 하나에만 속하고 지도판은 17개 지역과 등록된 메뉴만 쓴다", () => {
  const { restaurants } = parseRestaurants(snapshot, today);
  const categories = restaurantKinds.flatMap(({ categories }) => categories as readonly string[]);
  assert.equal(new Set(categories).size, categories.length);
  for (const { slug, category } of restaurants) assert.ok(restaurantKind(category), `${slug}: ${category}`);
  assert.equal(restaurantKind("없는 업종"), undefined);

  assert.deepEqual(restaurantMapTiles.map(({ region }) => region).sort(), restaurantRegions.map(({ id }) => id).sort());
  for (const { region, menu } of restaurantMapTiles) {
    assert.ok(restaurants.some((restaurant) => restaurant.region === region && restaurant.menus.some(({ name }) => name.includes(menu))), `${region}: ${menu}`);
    assert.ok(pickWithPhotos(restaurants.filter((restaurant) => restaurant.region === region), 1)[0]?.photo?.food, `${region}: 음식 사진`);
  }
});

test("사진 줄은 음식 사진과 서로 다른 지역을 먼저 고르고 차림표에는 짧은 메뉴만 쓴다", () => {
  const photo = { width: 900, height: 600 };
  const items = [
    { id: "none", region: "seoul" as const },
    { id: "place", region: "jeju" as const, photo },
    { id: "square", region: "busan" as const, photo: { width: 600, height: 600, food: true as const } },
    { id: "food-1", region: "seoul" as const, photo: { ...photo, food: true as const } },
    { id: "food-2", region: "seoul" as const, photo: { ...photo, food: true as const } },
  ];
  assert.deepEqual(pickWithPhotos(items, 4).map(({ id }) => id), ["food-1", "square", "place", "food-2"]);
  assert.deepEqual(pickWithPhotos(items, 9).length, 4);

  const board = (...names: string[]) => menuBoardNames(names.map((name) => ({ name })));
  assert.deepEqual(board("순댓국(특)", "순댓국", "아주 길어서 못 쓰는 정식", "수육", "전골", "만두", "냉면"), ["순댓국", "수육", "전골", "만두"]);
  assert.deepEqual(board("순살 닭강정 반반세트"), ["반반세트"]);
  for (const { slug, menus } of parseRestaurants(snapshot, today).restaurants) assert.ok(menuBoardNames(menus).length > 0, slug);
});

test("조회수가 없는 지역 목록은 음식 사진이 있는 곳을 앞에 두고 나머지는 등록 순서를 지킨다", () => {
  const catalog = parseRestaurants(snapshot, today);
  const listed = restaurantListings(catalog, "jeju").restaurants;
  const food = listed.filter(({ photo }) => photo?.food);
  assert.ok(food.length > 0);
  assert.deepEqual(listed.slice(0, food.length), food);
  assert.deepEqual(listed.slice(food.length), catalog.restaurants.filter(({ region, photo }) => region === "jeju" && !photo?.food));
});
