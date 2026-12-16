import assert from "node:assert/strict";
import test from "node:test";
import foods from "../src/data/content/foods.json" with { type: "json" };
import links from "../src/data/coupang-links.json" with { type: "json" };
import { ingredientName } from "../src/data/recipe-tools.ts";

test("파트너스 검색 링크는 실제 재료마다 서로 다른 파트너스 주소 하나를 쓴다", () => {
  const names = new Set(foods.foods.flatMap((food) => food.ingredients ?? []).map(({ name }) => ingredientName(name)));
  const urls = Object.values(links);
  assert.equal(new Set(urls).size, urls.length);
  for (const [name, url] of Object.entries(links)) {
    assert.match(url, /^https:\/\/link\.coupang\.com\/a\/[A-Za-z0-9]{10}$/, name);
    assert.ok(names.has(name), `${name}: 음식 재료에 없는 이름`);
  }
});
