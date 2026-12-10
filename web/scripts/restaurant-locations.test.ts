import assert from "node:assert/strict";
import test from "node:test";
import { districts, insertLocation, pickMatch, roadKey, sameAddress } from "./restaurant-locations.ts";

test("도로명+건물번호를 공백 없이 뽑는다", () => {
  assert.equal(roadKey("서울 성동구 연무장길 45"), "연무장길45");
  assert.equal(roadKey("인천광역시 부평구 부평대로32번길 16"), "부평대로32번길16");
  assert.equal(roadKey("부산광역시 부산진구 서면문화로 48-1 2층"), "서면문화로48-1");
  assert.equal(roadKey("서울 강남구 압구정로50길 7 1층"), "압구정로50길7");
  assert.equal(roadKey("제주특별자치도 제주시 어딘가"), null);
});

test("시·도 이름은 빼고 시·군·구만 모은다", () => {
  assert.deepEqual([...districts("서울특별시 성동구 연무장길 45")], ["성동구"]);
  assert.deepEqual([...districts("경기도 수원시 팔달구 정조로 1")], ["수원시", "팔달구"]);
  assert.deepEqual([...districts("세종특별자치시 조치원읍 새내로 1")], []);
});

test("같은 시·군·구와 같은 도로명+번호만 일치로 본다", () => {
  assert.equal(sameAddress("서울 성동구 연무장길 45", "성동구", "서울특별시 성동구 연무장길 45 (성수동2가)"), true);
  assert.equal(sameAddress("서울 성동구 연무장길 45", "성동구", "서울특별시 성동구 연무장길 47"), false, "번호가 다르면 다른 곳");
  assert.equal(sameAddress("서울 중구 중앙로 10", "중구", "대전광역시 동구 중앙로 10"), false, "같은 도로명이라도 구가 다르면 다른 곳");
  assert.equal(sameAddress("세종 조치원읍 새내로 1", "세종시", "세종특별자치시 세종시 새내로 1"), true, "district 필드로 시를 보완");
  assert.equal(sameAddress("세종특별자치시 금남면 대박길 9", "금남면", "세종특별자치시 금남면 대박길 9"), true, "시·군·구가 없으면 같은 시·도로 비교");
  assert.equal(sameAddress("세종특별자치시 금남면 대박길 9", "금남면", "충청남도 공주시 대박길 9"), false);
  assert.equal(sameAddress("세종특별자치시 금남면 대박길 9", "금남면", "서울특별시 대박길 9"), false, "시·도가 다르면 다른 곳");
});

test("주소가 맞는 항목이 정확히 하나일 때만 좌표를 쓰고, 범위를 벗어난 좌표는 버린다", () => {
  const r = { slug: "a", name: "가게", district: "성동구", address: "서울 성동구 연무장길 45" };
  const ok = { title: "가게", addr1: "서울특별시 성동구 연무장길 45", mapx: "127.05", mapy: "37.54", contentid: "1" };
  assert.deepEqual(pickMatch(r, [ok, { ...ok, addr1: "서울특별시 성동구 연무장길 99", mapx: "127.1" }]), {
    slug: "a", name: "가게", address: r.address, apiTitle: "가게", apiAddress: "서울특별시 성동구 연무장길 45", latitude: 37.54, longitude: 127.05, contentId: "1",
  });
  assert.equal(pickMatch(r, [ok, { ...ok, mapx: "127.06", contentid: "2" }]), null, "같은 주소에 좌표가 둘이면 고르지 않음");
  assert.equal(pickMatch(r, [{ ...ok, mapy: "0", mapx: "0" }]), null);
  assert.equal(pickMatch(r, []), null);
});

test("좌표는 checkedAt 줄 뒤에 기존 손 정리 형식대로 끼워 넣고 다른 줄은 건드리지 않는다", () => {
  const raw = [
    "{",
    '  "restaurants": [',
    "    {",
    '      "slug": "a",',
    '      "checkedAt": "2026-12-03",',
    '      "menus": [{ "name": "국밥" }]',
    "    },",
    "    {",
    '      "slug": "b",',
    '      "checkedAt": "2026-12-03",',
    '      "menus": [{ "name": "냉면" }]',
    "    }",
    "  ]",
    "}",
    "",
  ].join("\r\n");
  const out = insertLocation(raw, "b", { latitude: 37.5, longitude: 127.1, source: { title: "출처 · 가게", url: "https://example.com/a" } })!;
  const added = out.split("\r\n").filter((line) => !raw.split("\r\n").includes(line));
  assert.deepEqual(added, [
    '      "location": {',
    '        "latitude": 37.5,',
    '        "longitude": 127.1,',
    '        "source": {"title": "출처 · 가게", "url": "https://example.com/a"}',
    "      },",
  ]);
  const parsed = JSON.parse(out);
  assert.equal(parsed.restaurants[0].location, undefined);
  assert.deepEqual(parsed.restaurants[1].location, { latitude: 37.5, longitude: 127.1, source: { title: "출처 · 가게", url: "https://example.com/a" } });
  assert.equal(insertLocation(raw, "없음", { latitude: 1, longitude: 1, source: { title: "x", url: "https://x" } }), null);
});
