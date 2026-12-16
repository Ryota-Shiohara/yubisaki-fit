import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });
test("欠損、接触、停止、再計測", async ({ page }) => {
  await page.addInitScript(() => {
    for (const key of ["DeviceMotionEvent", "DeviceOrientationEvent"]) {
      Object.defineProperty(window, key, {
        value: { requestPermission: async () => "granted" },
        configurable: true,
      });
    }
  });
  await page.goto("/");
  await expect(page.getByText("未許可（開始時に確認）")).toHaveCount(2);
  await page.getByText("計測開始", { exact: true }).tap();
  await expect(page.getByText("計測中")).toBeVisible();
  await page.evaluate(() => {
    const send = () => {
      window.dispatchEvent(
        Object.assign(new Event("devicemotion"), {
          acceleration: { x: 1, y: 0, z: null },
        }),
      );
      window.dispatchEvent(
        Object.assign(new Event("deviceorientation"), {
          alpha: 30,
          beta: null,
          gamma: -2,
        }),
      );
    };
    window.testTimer = setInterval(send, 20);
  });
  await expect(page.getByText("X 1.00", { exact: true })).toBeVisible();
  await expect(page.getByText("Y 0.00", { exact: true })).toBeVisible();
  await expect(
    page.locator("article").first().getByText("Z —", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("γ -2.00", { exact: true })).toBeVisible();
  await expect(page.locator("time")).toHaveText("00:01");
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  await page.locator(".target").tap();
  await expect(page.locator("article line")).toHaveCount(8);
  await expect(page.locator(".pair code").nth(1)).toHaveText(
    /[1-9]\d* \/ [1-9]\d*/,
  );
  await page.getByText("通常スクロール").tap();
  await page
    .locator(".target")
    .dispatchEvent("pointercancel", { pointerId: 10 });
  await expect(page.getByText("中断 1 回")).toBeVisible();
  await page.getByText("計測停止").tap();
  const chart = page.locator(".plot path").first();
  const d = await chart.getAttribute("d");
  expect(d).toContain("L");
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 200)));
  expect(await chart.getAttribute("d")).toEqual(d);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.evaluate(() => clearInterval(window.testTimer));
  await page.getByText("再計測", { exact: true }).tap();
  await expect(page.getByText("接触 0 回")).toBeVisible();
  await expect(chart).toHaveAttribute("d", "");
});
test("拒否と非対応を区別する", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "DeviceMotionEvent", {
      value: { requestPermission: async () => "denied" },
    });
    Object.defineProperty(window, "DeviceOrientationEvent", {
      value: undefined,
    });
  });
  await page.goto("/");
  await expect(page.getByText("非対応")).toBeVisible();
  await page.getByText("計測開始", { exact: true }).click();
  await expect(page.getByText("拒否")).toBeVisible();
  await expect(page.getByText("受信なし")).toHaveCount(4);
});
