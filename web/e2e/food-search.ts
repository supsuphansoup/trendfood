import type { Page } from "@playwright/test";

export async function openFoodSearch(page: Page) {
  const open = page.getByRole("button", { name: "음식 검색 열기" });
  const search = page.getByRole("searchbox", { name: "음식 이름이나 재료로 검색" });
  // 스크롤 직후에는 목록 위 검색창이 한 프레임 늦게 사라진다. 화면이 반영된 뒤 열려 있는지 판단한다.
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  if (await open.isVisible() && !(await search.isVisible())) await open.click();
}
