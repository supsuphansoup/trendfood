import type { Page } from "@playwright/test";

export async function openFoodSearch(page: Page) {
  const open = page.getByRole("button", { name: "음식 검색 열기" });
  const search = page.getByRole("searchbox", { name: "음식 이름이나 재료로 검색" });
  if (await open.isVisible() && !(await search.isVisible())) await open.click();
}
