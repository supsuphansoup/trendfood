export const restaurantRegions = [
  { id: "seoul", name: "서울", addressPrefix: "서울" },
  { id: "gyeonggi", name: "경기", addressPrefix: "경기도" },
  { id: "busan", name: "부산", addressPrefix: "부산" },
  { id: "incheon", name: "인천", addressPrefix: "인천광역시" },
  { id: "daegu", name: "대구", addressPrefix: "대구광역시" },
  { id: "gwangju", name: "광주", addressPrefix: "전남광주통합특별시" },
  { id: "daejeon", name: "대전", addressPrefix: "대전광역시" },
  { id: "ulsan", name: "울산", addressPrefix: "울산광역시" },
  { id: "sejong", name: "세종", addressPrefix: "세종특별자치시" },
  { id: "gangwon", name: "강원", addressPrefix: "강원특별자치도" },
  { id: "chungbuk", name: "충북", addressPrefix: "충청북도" },
  { id: "chungnam", name: "충남", addressPrefix: "충청남도" },
  { id: "jeonbuk", name: "전북", addressPrefix: "전북특별자치도" },
  { id: "jeonnam", name: "전남", addressPrefix: "전남광주통합특별시" },
  { id: "gyeongbuk", name: "경북", addressPrefix: "경상북도" },
  { id: "gyeongnam", name: "경남", addressPrefix: "경상남도" },
  { id: "jeju", name: "제주", addressPrefix: "제주특별자치도" },
] as const;

export type RestaurantRegion = (typeof restaurantRegions)[number]["id"];
/** 전국 지도판의 배치 순서(4열). 실제 위치를 따라 서쪽에서 동쪽, 북쪽에서 남쪽으로 놓고 제주는 맨 아래에 둔다. 메뉴는 등록된 음식점에 있는 이름만 쓴다. */
export const restaurantMapTiles: { region: RestaurantRegion; menu: string }[] = [
  { region: "incheon", menu: "짜장면" }, { region: "seoul", menu: "평양냉면" }, { region: "gyeonggi", menu: "부대찌개" }, { region: "gangwon", menu: "닭갈비" },
  { region: "chungnam", menu: "순대국밥" }, { region: "sejong", menu: "파닭" }, { region: "chungbuk", menu: "어탕국수" }, { region: "gyeongbuk", menu: "찜닭" },
  { region: "jeonbuk", menu: "전주비빔밥" }, { region: "daejeon", menu: "튀김소보로" }, { region: "daegu", menu: "막창" }, { region: "ulsan", menu: "언양불고기" },
  { region: "gwangju", menu: "떡갈비" }, { region: "jeonnam", menu: "홍어삼합" }, { region: "gyeongnam", menu: "진주냉면" }, { region: "busan", menu: "돼지국밥" },
  { region: "jeju", menu: "고기국수" },
];

/** 세부 업종을 손님이 고르는 음식 종류로 묶는다. 새 업종을 넣으면 여기에도 추가한다(단위 테스트가 확인). */
export const restaurantKinds = [
  { id: "meat", name: "고기", categories: ["돼지고기구이", "한우구이", "고기구이", "돼지갈비", "소갈비", "찜갈비", "갈비요리", "떡갈비", "언양불고기", "막창구이", "곱창구이", "닭갈비", "닭강정", "치킨", "찜닭", "닭요리", "오리요리", "흑염소요리"] },
  { id: "soup", name: "국밥·탕", categories: ["감자탕", "돼지곰탕", "삼계탕", "곰탕", "돼지국밥", "소국밥", "추어탕", "국밥", "해장국", "대구탕", "순대국밥", "설렁탕", "부대찌개", "따로국밥", "매운탕", "병천순대", "소머리국밥", "국밥·탕", "민물매운탕", "다슬기탕", "전골", "삼계탕·냉면", "해물뚝배기", "게국지"] },
  { id: "noodle", name: "면", categories: ["평양냉면·돼지갈비", "평양냉면", "냉면", "밀면", "칼국수·만두", "칼국수", "막국수", "제주식 국수", "보말칼국수", "국수", "회국수", "메밀냉면", "어탕국수", "진주냉면", "막국수·메밀", "라멘", "칼국수·국수"] },
  { id: "seafood", name: "해산물", categories: ["활어회", "횟집", "물회·횟집", "물회", "게장", "낙지 요리", "낙지요리", "복요리", "복어불고기", "새우요리", "전복요리", "송어요리", "송어회", "굴요리", "재첩요리", "주꾸미요리", "곰장어구이", "장어구이", "아귀찜", "코다리요리", "홍어요리", "갈치요리"] },
  { id: "rice", name: "한식·밥상", categories: ["한식", "한정식", "한정식·떡갈비", "비빔밥", "전주비빔밥", "멍게비빔밥", "무국·비빔밥", "비빔밥·냉면", "두부요리", "두부두루치기", "순두부", "쌈밥", "죽", "파전", "육전", "찜요리"] },
  { id: "world", name: "중식·양식·분식", categories: ["중식", "양식", "피자", "햄버거", "돈가스", "초밥", "분식", "만두", "김밥"] },
  { id: "cafe", name: "카페·빵", categories: ["카페", "찻집", "베이커리", "베이커리·카페", "제과점"] },
] as const;
export type RestaurantKind = (typeof restaurantKinds)[number]["id"];
export const restaurantKind = (category: string): RestaurantKind | undefined =>
  restaurantKinds.find(({ categories }) => (categories as readonly string[]).includes(category))?.id;

const gwangjuDistricts = new Set(["동구", "서구", "남구", "북구", "광산구"]);
export const restaurantViewSources: Partial<Record<RestaurantRegion, { name: string; host: string }>> = {
  busan: { name: "비짓부산", host: "visitbusan.net" },
  incheon: { name: "인천투어", host: "itour.incheon.go.kr" },
};
export type RestaurantSource = { title: string; url: string };
export type RestaurantMenu = { name: string; highlight?: "대표" | "인기"; portion?: string; price?: number };
type RestaurantLocation = { latitude: number; longitude: number; source: RestaurantSource };
type RestaurantViews = { count: number; checkedAt: string; source: RestaurantSource };
type RestaurantPhoto = {
  alt: string;
  width: number;
  height: number;
  /** 음식이 주인공인 사진. 첫 화면 사진 줄에 먼저 쓴다. */
  food?: true;
  source: RestaurantSource;
  license: RestaurantSource;
  changes?: string;
};
export type Restaurant = {
  slug: string;
  name: string;
  region: RestaurantRegion;
  district: string;
  category: string;
  address: string;
  checkedAt: string;
  location?: RestaurantLocation;
  photo?: RestaurantPhoto;
  portalViews?: RestaurantViews;
  menus: RestaurantMenu[];
  sources: RestaurantSource[];
};

export type RestaurantRanking = {
  region: RestaurantRegion;
  kind: "popular" | "rising";
  from: string;
  through: string;
  metric: string;
  source: RestaurantSource;
  entries: { slug: string; rank: number }[];
};

type RestaurantCatalog = { restaurants: Restaurant[]; rankings: RestaurantRanking[] };

const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const date = (value: unknown): value is string => text(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const positiveInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

function isSource(value: unknown): value is RestaurantSource {
  if (!object(value) || !text(value.title) || !text(value.url)) return false;
  try {
    const url = new URL(value.url);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function parseRestaurants(raw: unknown, today: string): RestaurantCatalog {
  const fail = (message: string): never => { throw new Error(`음식점 콘텐츠 검증 실패: ${message}`); };
  if (!object(raw) || !Array.isArray(raw.restaurants) || !Array.isArray(raw.rankings)) return fail("음식점·순위 목록이 필요해요");

  const regionsBySlug = new Map<string, unknown>();
  const addresses = new Set<string>();
  for (const restaurant of raw.restaurants) {
    if (!object(restaurant) || !text(restaurant.slug) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(restaurant.slug) ||
      restaurant.slug === "region" || regionsBySlug.has(restaurant.slug)) return fail("고유한 지점 주소 키가 필요해요");
    const { slug, region, address, checkedAt, menus, sources, photo, location, portalViews } = restaurant;
    const regionInfo = restaurantRegions.find(({ id }) => id === region);
    const isGwangjuDistrict = typeof restaurant.district === "string" && gwangjuDistricts.has(restaurant.district);
    if (!regionInfo || !text(restaurant.name) || !text(restaurant.district) || !text(restaurant.category) ||
      !text(address) || !address.startsWith(`${regionInfo.addressPrefix} ${restaurant.district} `) ||
      (region === "gwangju" && !isGwangjuDistrict) || (region === "jeonnam" && isGwangjuDistrict) ||
      addresses.has(address) || !date(checkedAt) || checkedAt > today) return fail(`${slug}: 지역·주소·확인 날짜를 확인해 주세요`);
    regionsBySlug.set(slug, region);
    addresses.add(address);

    if (!Array.isArray(sources) || sources.length === 0 || !sources.every(isSource)) return fail(`${slug}: 확인 가능한 HTTPS 출처가 필요해요`);
    if (location !== undefined && (!object(location) || !isSource(location.source) ||
      typeof location.latitude !== "number" || !(location.latitude >= 33 && location.latitude <= 39) ||
      typeof location.longitude !== "number" || !(location.longitude >= 124 && location.longitude <= 132))) {
      return fail(`${slug}: 국내 지점 좌표와 지도 출처를 확인해 주세요`);
    }
    if (photo !== undefined && (!object(photo) || !text(photo.alt) || !positiveInteger(photo.width) || !positiveInteger(photo.height) ||
      (photo.food !== undefined && photo.food !== true) ||
      !isSource(photo.source) || !isSource(photo.license) || (photo.changes !== undefined && !text(photo.changes)))) {
      return fail(`${slug}: 사진 설명·크기·출처·이용 조건을 확인해 주세요`);
    }
    if (portalViews !== undefined) {
      const viewSource = restaurantViewSources[regionInfo.id];
      if (!viewSource || !object(portalViews) || (portalViews.count !== 0 && !positiveInteger(portalViews.count)) ||
        !date(portalViews.checkedAt) || portalViews.checkedAt > today || !isSource(portalViews.source) ||
        new URL(portalViews.source.url).hostname.replace(/^www\./, "") !== viewSource.host) {
        return fail(`${slug}: 소개 페이지 조회수·확인 날짜·출처를 확인해 주세요`);
      }
    }
    if (!Array.isArray(menus) || menus.length === 0) return fail(`${slug}: 확인된 메뉴가 필요해요`);
    const menuNames = new Set<string>();
    for (const menu of menus) {
      if (!object(menu) || !text(menu.name) || menuNames.has(menu.name) ||
        (menu.highlight !== undefined && menu.highlight !== "대표" && menu.highlight !== "인기") ||
        (menu.portion !== undefined && !text(menu.portion)) ||
        (menu.price !== undefined && !positiveInteger(menu.price))) return fail(`${slug}: 메뉴명·대표/인기 표시·가격을 확인해 주세요`);
      menuNames.add(menu.name);
    }
  }

  const rankingKeys = new Set<string>();
  for (const ranking of raw.rankings) {
    if (!object(ranking) || !restaurantRegions.some(({ id }) => id === ranking.region) ||
      (ranking.kind !== "popular" && ranking.kind !== "rising") ||
      !date(ranking.from) || !date(ranking.through) || ranking.from > ranking.through || ranking.through > today ||
      !text(ranking.metric) || !isSource(ranking.source) || !Array.isArray(ranking.entries) || !ranking.entries.length) {
      return fail("순위의 지역·종류·집계 기간·지표·출처를 확인해 주세요");
    }
    const key = `${ranking.region}/${ranking.kind}`;
    if (rankingKeys.has(key)) return fail(`${key}: 같은 지역과 종류의 순위가 중복돼요`);
    rankingKeys.add(key);
    const slugs = new Set<string>();
    const ranks = new Set<number>();
    for (const entry of ranking.entries) {
      if (!object(entry) || !text(entry.slug) || regionsBySlug.get(entry.slug) !== ranking.region ||
        slugs.has(entry.slug) || !positiveInteger(entry.rank) || ranks.has(entry.rank)) {
        return fail(`${key}: 같은 지역의 지점과 원본 등수를 확인해 주세요`);
      }
      slugs.add(entry.slug);
      ranks.add(entry.rank);
    }
  }
  return raw as RestaurantCatalog;
}

export function restaurantListings(catalog: RestaurantCatalog, region?: RestaurantRegion) {
  const viewRegions = Object.keys(restaurantViewSources);
  // 포털 간 누적 수치는 서로 비교할 수 없어 조회수가 있는 지점을 지역별로 묶는다.
  const group = (restaurant: Restaurant) => restaurant.portalViews ? viewRegions.indexOf(restaurant.region) : viewRegions.length;
  const restaurants = catalog.restaurants
    .filter((restaurant) => !region || restaurant.region === region)
    .sort((a, b) => group(a) - group(b) || (b.portalViews?.count ?? -1) - (a.portalViews?.count ?? -1) ||
      // 조회수가 없는 곳은 음식 사진이 있는 곳을 앞에 둔다. 나머지는 등록 순서를 지킨다.
      (a.portalViews ? 0 : Number(!!b.photo?.food) - Number(!!a.photo?.food)));
  const viewRanks: Partial<Record<string, number>> = {};
  if (region) {
    let lastCount: number | undefined;
    let lastRank = 0;
    for (const [index, { slug, portalViews }] of restaurants.entries()) {
      if (!portalViews) break;
      if (portalViews.count !== lastCount) lastRank = index + 1;
      viewRanks[slug] = lastRank;
      lastCount = portalViews.count;
    }
  }
  const bySlug = new Map(restaurants.map((restaurant) => [restaurant.slug, restaurant]));
  const rankings = catalog.rankings.filter((ranking) => ranking.region === region).map((ranking) => ({
    ...ranking,
    rows: [...ranking.entries].sort((a, b) => a.rank - b.rank).map(({ slug, rank }) => ({
      // 지점 참조와 소속은 공개 파일 검증에서 확인한다.
      restaurant: bySlug.get(slug)!,
      rank,
    })),
  }));
  return { restaurants, rankings, viewRanks };
}

/** 목록 화면에 필요한 값만 남긴다. 출처·좌표·사진 이용 조건은 상세 화면에서 보여 준다. */
export function restaurantSummary({ slug, name, region, district, category, address, menus, photo, portalViews }: Restaurant) {
  return {
    slug, name, region, district, category, address,
    menus: menus.map(({ name, highlight }) => ({ name, highlight })),
    photo: photo && { width: photo.width, height: photo.height, food: photo.food },
    portalViews: portalViews && { count: portalViews.count },
  };
}
export type RestaurantSummary = ReturnType<typeof restaurantSummary>;

/** 3:2 칸에 꽉 차는 음식 사진 → 다른 음식 사진 → 나머지 사진 순으로, 되도록 지역이 겹치지 않게 고른다. */
export function pickWithPhotos<T extends Pick<Restaurant, "region"> & { photo?: { width: number; height: number; food?: true } }>(restaurants: T[], count: number): T[] {
  const order = ({ photo }: T) => !photo?.food ? 2 : Math.abs(photo.width / photo.height - 1.5) < 0.05 ? 0 : 1;
  const candidates = restaurants.filter(({ photo }) => photo).sort((a, b) => order(a) - order(b));
  const seen = new Set<string>();
  const distinct = candidates.filter(({ region }) => !seen.has(region) && !!seen.add(region));
  return [...distinct, ...candidates.filter((restaurant) => !distinct.includes(restaurant))].slice(0, count);
}

/** 사진이 없는 음식점의 벽 차림표에 세로로 적을 짧은 메뉴 이름. */
export function menuBoardNames(menus: Pick<RestaurantMenu, "name">[], count = 4): string[] {
  const names = menus.map(({ name }) => name.replace(/\s*[([].*$/, "").trim()).filter(Boolean);
  const short = [...new Set(names.filter((name) => name.length <= 7))];
  return (short.length ? short : names.slice(0, 1).map((name) => name.split(" ").at(-1)!.slice(0, 7))).slice(0, count);
}

export const restaurantPath = (slug: string) => `/restaurants/${slug}`;
export const restaurantPhotoPath = (slug: string) => `/restaurant-photos/${slug}.jpg`;
export const restaurantRegionPath = (region?: RestaurantRegion) =>
  region ? `/restaurants/region/${region}` : "/restaurants";
export const restaurantMapUrl = (address: string) =>
  `https://map.kakao.com/link/search/${encodeURIComponent(address)}`;

export function restaurantMapEmbedUrl({ latitude, longitude }: RestaurantLocation) {
  const bounds = [longitude - 0.0025, latitude - 0.0015, longitude + 0.0025, latitude + 0.0015];
  const params = new URLSearchParams({
    bbox: bounds.map((coordinate) => coordinate.toFixed(7)).join(","),
    layer: "mapnik",
    marker: `${latitude},${longitude}`,
  });
  return `https://www.openstreetmap.org/export/embed.html?${params}`;
}
