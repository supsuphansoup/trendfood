import assert from "node:assert/strict";
import test from "node:test";
import links from "../src/data/coupang-links.json" with { type: "json" };
import { ingredientName } from "../src/data/recipe-tools.ts";

// 링크가 없는 새 재료는 일반 검색으로 연결되므로 여기서 막지 않는다(새 음식 배포가 멈추지 않게).
test("파트너스 검색 링크는 용량을 뺀 재료 이름과 파트너스 주소로만 적는다", () => {
  for (const [name, url] of Object.entries(links)) {
    assert.equal(ingredientName(name), name);
    assert.match(url, /^https:\/\/link\.coupang\.com\/a\/[A-Za-z0-9]{10}$/, name);
  }
});
