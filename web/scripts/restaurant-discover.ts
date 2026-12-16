// 새 음식점 후보를 한국관광공사 TourAPI(국문 관광정보 서비스_GW)에서 받아 보고서만 만든다. 데이터 파일은 바꾸지 않는다.
//   list   <보고서.json> : 전국 음식점 목록(주소·좌표·사진 주소·수정일)
//   detail <보고서.json> : 환경변수 CONTENT_IDS(쉼표 구분)의 대표 메뉴·취급 메뉴·영업시간
import { writeFileSync } from "node:fs";

const BASE = "https://apis.data.go.kr/B551011/KorService2";
type Item = Record<string, string | undefined>;

/** 쉼표·공백으로 나눈 콘텐츠 번호. 숫자가 아닌 값이 있으면 멈춘다. */
export function parseContentIds(value: string) {
  const ids = [...new Set(value.split(/[\s,]+/).filter(Boolean))];
  const bad = ids.find((id) => !/^\d{1,12}$/.test(id));
  if (bad) throw new Error(`콘텐츠 번호가 아니에요: ${bad.slice(0, 20)}`);
  return ids;
}

/** 응답 본문에서 항목과 전체 개수를 꺼낸다. 정상 응답이 아니면 오류를 낸다. */
export function parseResponse(text: string): { items: Item[]; total: number } {
  let body;
  try { body = JSON.parse(text); } catch { throw new Error(`JSON 아님: ${text.slice(0, 120)}`); }
  const header = body.response?.header;
  if (header?.resultCode !== "0000") throw new Error(`resultCode ${header?.resultCode}: ${header?.resultMsg}`);
  const item = body.response.body?.items?.item;
  return { items: item ? (Array.isArray(item) ? item : [item]) : [], total: Number(body.response.body?.totalCount ?? 0) };
}

async function call(path: string, params: Record<string, string>) {
  const key = process.env.TOUR_API_KEY;
  if (!key) throw new Error("TOUR_API_KEY 가 없어요.");
  const query = new URLSearchParams({ MobileOS: "ETC", MobileApp: "vviralfood", _type: "json", ...params });
  // 인코딩된 키를 넣어도 두 번 인코딩되지 않게 한 번 풀어서 넣는다.
  const res = await fetch(`${BASE}/${path}?serviceKey=${encodeURIComponent(key.includes("%") ? decodeURIComponent(key) : key)}&${query}`);
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 120)}`);
  return parseResponse(text);
}

const pick = (item: Item, keys: string[]) => Object.fromEntries(keys.filter((key) => item[key]).map((key) => [key, item[key]]));

async function list(out: string) {
  const items: object[] = [];
  let total = 1;
  for (let page = 1; items.length < total && page <= 40; page++) {
    const result = await call("areaBasedList2", { contentTypeId: "39", arrange: "C", numOfRows: "1000", pageNo: String(page) });
    if (!result.items.length) break;
    total = result.total;
    items.push(...result.items.map((item) => pick(item, ["contentid", "title", "addr1", "addr2", "mapx", "mapy", "createdtime", "modifiedtime", "firstimage", "cpyrhtDivCd", "cat3", "lclsSystm3"])));
  }
  writeFileSync(out, JSON.stringify({ checkedAt: new Date().toISOString().slice(0, 10), total, items }));
  console.log(`전체 ${total} · 받은 목록 ${items.length}`);
}

async function detail(out: string) {
  const ids = parseContentIds(process.env.CONTENT_IDS ?? "");
  const items: object[] = [];
  const errors: string[] = [];
  for (const id of ids) {
    try {
      const { items: [item] } = await call("detailIntro2", { contentTypeId: "39", contentId: id });
      if (item) items.push(pick(item, ["contentid", "firstmenu", "treatmenu", "opentimefood", "restdatefood"]));
    } catch (error) {
      errors.push(`${id}: ${(error as Error).message}`);
      if (errors.length >= 5) break; // 키·호출 한도 문제면 일찍 멈춘다
    }
    await new Promise((resolve) => setTimeout(resolve, 120));
  }
  writeFileSync(out, JSON.stringify({ checkedAt: new Date().toISOString().slice(0, 10), items, errors }));
  console.log(`요청 ${ids.length} · 받음 ${items.length} · 오류 ${errors.length}`);
  if (errors.length) console.log(errors.join("\n"));
}

if (process.argv[1]?.endsWith("restaurant-discover.ts")) {
  const [mode, file] = process.argv.slice(2);
  if (mode === "list" && file) await list(file);
  else if (mode === "detail" && file) await detail(file);
  else { console.error("사용법: node scripts/restaurant-discover.ts list|detail <보고서.json>"); process.exit(1); }
}
