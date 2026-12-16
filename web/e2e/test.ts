import { test as base, type Page } from "@playwright/test";

export * from "@playwright/test";

// 느린 CI에서는 하이드레이션 전에 누른 클릭·입력이 무시된다(2026-12-09~10 CI 실패 3건).
// 전체 페이지를 새로 불러온 뒤에는 네트워크가 조용해지고 브라우저가 한가해질 때까지 기다린다.
async function settle(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  await page
    .evaluate(() => new Promise((resolve) => requestIdleCallback(() => resolve(null), { timeout: 2_000 })))
    .catch(() => {});
}

export const test = base.extend({
  context: async ({ context }, provide) => {
    // 테스트가 실제 파트너스 링크를 눌러 클릭 실적을 만들지 않게 막는다. 테스트가 따로 건 route 가 우선한다.
    await context.route(/^https?:\/\/link\.coupang\.com\//, (route) => route.fulfill({ contentType: "text/html", body: "<!doctype html><title>구매 테스트</title>" }));
    await provide(context);
  },
  page: async ({ page }, provide) => {
    // page.clock 으로 시간을 멈춘 테스트는 브라우저 타이머가 돌지 않으므로 공통 대기를 건너뛴다(그 테스트가 직접 기다린다).
    let clockInstalled = false;
    const install = page.clock.install.bind(page.clock);
    page.clock.install = async (...args: Parameters<Page["clock"]["install"]>) => {
      clockInstalled = true;
      return install(...args);
    };
    const goto = page.goto.bind(page);
    const reload = page.reload.bind(page);
    page.goto = async (...args: Parameters<Page["goto"]>) => {
      const response = await goto(...args);
      if (!clockInstalled) await settle(page);
      return response;
    };
    page.reload = async (...args: Parameters<Page["reload"]>) => {
      const response = await reload(...args);
      if (!clockInstalled) await settle(page);
      return response;
    };
    await provide(page);
  },
});
