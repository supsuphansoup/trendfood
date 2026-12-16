import assert from "node:assert/strict";
import test from "node:test";
import { parseContentIds, parseResponse } from "./restaurant-discover.ts";

test("콘텐츠 번호는 숫자만 받고 중복을 없앤다", () => {
  assert.deepEqual(parseContentIds("12, 34\n12,"), ["12", "34"]);
  assert.throws(() => parseContentIds("12,$(x)"), /콘텐츠 번호가 아니에요/);
});

test("TourAPI 응답은 한 건·여러 건·빈 목록을 모두 읽고 오류 응답은 알린다", () => {
  const response = (items: unknown, resultCode = "0000") => JSON.stringify({ response: { header: { resultCode, resultMsg: "메시지" }, body: { items, totalCount: 2 } } });
  assert.deepEqual(parseResponse(response({ item: { title: "가" } })), { items: [{ title: "가" }], total: 2 });
  assert.equal(parseResponse(response({ item: [{ title: "가" }, { title: "나" }] })).items.length, 2);
  assert.deepEqual(parseResponse(response("")).items, []);
  assert.throws(() => parseResponse(response("", "22")), /resultCode 22/);
  assert.throws(() => parseResponse("<xml/>"), /JSON 아님/);
});
