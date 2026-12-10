// 음식점 지도 좌표를 한국관광공사 TourAPI(국문 관광정보 서비스_GW)에서 찾아 주소와 대조한다.
//   fetch  <보고서.json> : GitHub Actions 에서 TOUR_API_KEY 로 좌표가 없는 음식점을 조회해 보고서만 쓴다(데이터 파일은 바꾸지 않음).
//   apply  <보고서.json> : 사람이 보고서를 확인한 뒤 로컬에서 실행해, 주소가 정확히 일치한 곳만 restaurants.json 에 넣는다.
import { readFileSync, writeFileSync } from "node:fs";

const DATA = new URL("../src/data/restaurants.json", import.meta.url);
const ENDPOINT = "https://apis.data.go.kr/B551011/KorService2/searchKeyword2";
export const LOCATION_SOURCE = { title: "한국관광공사 국문 관광정보 서비스(TourAPI)", url: "https://www.data.go.kr/data/15101578/openapi.do" };

type Restaurant = { slug: string; name: string; district: string; address: string; location?: unknown };
type ApiItem = { title?: string; addr1?: string; addr2?: string; mapx?: string; mapy?: string; contentid?: string };
export type Match = { slug: string; name: string; address: string; apiTitle: string; apiAddress: string; latitude: number; longitude: number; contentId: string };
type Report = { checkedAt: string; matched: Match[]; unmatched: { slug: string; name: string; address: string; candidates: string[] }[]; errors: string[] };

/** 도로명 + 건물번호(예: "연무장길45", "부평대로32번길16")를 공백 없이 뽑는다. 없으면 null. */
export function roadKey(address: string) {
  const m = address.replace(/\s+/g, " ").match(/([가-힣A-Za-z0-9.·]+(?:로|길)(?:\s?\d+(?:번)?(?:길|로))?)\s?(\d+(?:-\d+)?)/);
  return m ? `${m[1].replace(/\s/g, "")}${m[2]}` : null;
}

/** 시·군·구 이름(예: "성동구", "부평구", "수원시")을 모은다. 시·도 이름은 뺀다. */
export function districts(address: string) {
  return new Set(address.split(/\s+/).filter((t) => /^[가-힣]+(시|군|구)$/.test(t) && !/(특별시|광역시|특별자치시)$/.test(t)));
}

/** 시·도 이름 앞 두 글자(예: "서울특별시"·"서울" → "서울", "세종특별자치시" → "세종"). */
const province = (address: string) => address.trim().slice(0, 2);

/** 우리 주소와 같은 시·군·구에 있고 도로명+건물번호가 정확히 같으면 일치로 본다.
 *  세종처럼 시·군·구가 없는 주소는 같은 시·도인지로 비교한다. */
export function sameAddress(ours: string, district: string, theirs: string) {
  const key = roadKey(ours);
  if (!key || key !== roadKey(theirs)) return false;
  const theirDistricts = districts(theirs);
  if (theirDistricts.size === 0) return districts(ours).size === 0 && province(ours) === province(theirs);
  const mine = districts(ours);
  mine.add(district);
  return [...theirDistricts].some((d) => mine.has(d));
}

/** 응답 항목 중 주소가 일치하는 항목이 정확히 하나일 때만 좌표를 돌려준다. */
export function pickMatch(restaurant: Restaurant, items: ApiItem[]): Match | null {
  const hits = items.filter((it) => it.addr1 && sameAddress(restaurant.address, restaurant.district, `${it.addr1} ${it.addr2 ?? ""}`));
  const unique = new Map(hits.map((it) => [`${it.mapy},${it.mapx}`, it]));
  if (unique.size !== 1) return null;
  const it = [...unique.values()][0];
  const latitude = Number(it.mapy), longitude = Number(it.mapx);
  if (!(latitude >= 33 && latitude <= 39 && longitude >= 124 && longitude <= 132)) return null;
  return { slug: restaurant.slug, name: restaurant.name, address: restaurant.address, apiTitle: String(it.title), apiAddress: `${it.addr1} ${it.addr2 ?? ""}`.trim(), latitude, longitude, contentId: String(it.contentid) };
}

async function search(key: string, keyword: string): Promise<ApiItem[]> {
  const params = new URLSearchParams({ MobileOS: "ETC", MobileApp: "vviralfood", _type: "json", numOfRows: "30", pageNo: "1", arrange: "A", contentTypeId: "39", keyword });
  // 인코딩된 키를 넣어도 두 번 인코딩되지 않게 한 번 풀어서 넣는다.
  const url = `${ENDPOINT}?serviceKey=${encodeURIComponent(key.includes("%") ? decodeURIComponent(key) : key)}&${params}`;
  const res = await fetch(url);
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 120)}`);
  let body: { response?: { header?: { resultCode?: string; resultMsg?: string }; body?: { items?: { item?: ApiItem | ApiItem[] } | "" } } };
  try { body = JSON.parse(text); } catch { throw new Error(`JSON 아님: ${text.slice(0, 120)}`); }
  const code = body.response?.header?.resultCode;
  if (code !== "0000") throw new Error(`resultCode ${code}: ${body.response?.header?.resultMsg}`);
  const item = body.response?.body?.items && typeof body.response.body.items === "object" ? body.response.body.items.item : undefined;
  return item ? (Array.isArray(item) ? item : [item]) : [];
}

const readData = () => {
  const raw = readFileSync(DATA, "utf8");
  return { raw, data: JSON.parse(raw) as { restaurants: Restaurant[] } };
};

async function fetchReport(out: string) {
  const key = process.env.TOUR_API_KEY;
  if (!key) throw new Error("TOUR_API_KEY 가 없어요.");
  const { data } = readData();
  const report: Report = { checkedAt: new Date().toISOString().slice(0, 10), matched: [], unmatched: [], errors: [] };
  for (const r of data.restaurants.filter((x) => !x.location)) {
    try {
      // 이름 그대로, 안 되면 공백을 뺀 이름으로 한 번 더 찾는다.
      let items = await search(key, r.name);
      let match = pickMatch(r, items);
      if (!match && /\s/.test(r.name)) {
        const more = await search(key, r.name.replace(/\s+/g, ""));
        items = [...items, ...more];
        match = pickMatch(r, items);
      }
      if (match) report.matched.push(match);
      else report.unmatched.push({ slug: r.slug, name: r.name, address: r.address, candidates: items.slice(0, 5).map((it) => `${it.title} | ${it.addr1 ?? ""}`) });
    } catch (error) {
      report.errors.push(`${r.slug}: ${(error as Error).message}`);
      if (report.errors.length >= 3 && report.matched.length === 0) break; // 키·주소 문제면 일찍 멈춘다
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`일치 ${report.matched.length} · 불일치 ${report.unmatched.length} · 오류 ${report.errors.length}`);
  if (report.errors.length) console.log(report.errors.slice(0, 5).join("\n"));
}

/** 손으로 정리한 파일 형식을 지키려고, 해당 음식점의 "checkedAt" 줄 바로 뒤에 location 블록만 글자로 끼워 넣는다. */
export function insertLocation(raw: string, slug: string, location: { latitude: number; longitude: number; source: { title: string; url: string } }) {
  const nl = raw.includes("\r\n") ? "\r\n" : "\n";
  const start = raw.indexOf(`"slug": ${JSON.stringify(slug)}`);
  if (start < 0) return null;
  const next = raw.indexOf(`"slug": `, start + 1);
  const at = raw.indexOf(`"checkedAt": `, start);
  if (at < 0 || (next >= 0 && at > next)) return null;
  const lineStart = raw.lastIndexOf("\n", at) + 1;
  const indent = raw.slice(lineStart, at);
  const lineEnd = raw.indexOf(nl, at);
  const block = [
    `${indent}"location": {`,
    `${indent}  "latitude": ${location.latitude},`,
    `${indent}  "longitude": ${location.longitude},`,
    `${indent}  "source": {"title": ${JSON.stringify(location.source.title)}, "url": ${JSON.stringify(location.source.url)}}`,
    `${indent}},`,
  ].join(nl);
  return `${raw.slice(0, lineEnd + nl.length)}${block}${nl}${raw.slice(lineEnd + nl.length)}`;
}

function apply(input: string) {
  const report = JSON.parse(readFileSync(input, "utf8")) as Report;
  let { raw, data } = readData();
  let added = 0;
  for (const m of report.matched) {
    const r = data.restaurants.find((x) => x.slug === m.slug);
    if (!r || r.location || r.address !== m.address) continue; // 보고서 뒤에 바뀐 곳은 건너뛴다
    if (!sameAddress(r.address, r.district, m.apiAddress)) continue;
    const location = { latitude: m.latitude, longitude: m.longitude, source: { ...LOCATION_SOURCE, title: `${LOCATION_SOURCE.title} · ${m.apiTitle}` } };
    const next = insertLocation(raw, m.slug, location);
    if (!next) continue;
    raw = next;
    added++;
  }
  data = JSON.parse(raw); // 끼워 넣은 결과가 올바른 JSON 인지 확인
  if (data.restaurants.filter((x) => x.location).length < added) throw new Error("좌표 반영 결과가 맞지 않아요.");
  writeFileSync(DATA, raw);
  console.log(`좌표 추가 ${added}곳`);
}

if (process.argv[1]?.endsWith("restaurant-locations.ts")) {
  const [mode, file] = process.argv.slice(2);
  if (mode === "fetch" && file) await fetchReport(file);
  else if (mode === "apply" && file) apply(file);
  else if (mode) { console.error("사용법: node scripts/restaurant-locations.ts fetch|apply <보고서.json>"); process.exit(1); }
}
