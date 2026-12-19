import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
test("自動判定の安定化、接触中の保留、持ち替え、手動復帰", async ({ page }) => {
  await page.addInitScript(() => {
    window.sign = 1;
    window.authorizations = 0;
    for (const key of ["DeviceMotionEvent", "DeviceOrientationEvent"]) {
      Object.defineProperty(window, key, {
        value: {
          requestPermission: async () => {
            window.authorizations++;
            return "granted";
          },
        },
        configurable: true,
      });
    }
    setInterval(() => {
      const k = window.sign;
      window.dispatchEvent(
        Object.assign(new Event("devicemotion"), {
          acceleration: { x: 0, y: 0, z: 0 },
          accelerationIncludingGravity: { x: k * 8, y: -4, z: 8 },
          rotationRate: { alpha: 0, beta: 0, gamma: 0 },
        }),
      );
      window.dispatchEvent(
        Object.assign(new Event("deviceorientation"), {
          beta: 25,
          gamma: k * 45,
        }),
      );
    }, 16);
  });
  await page.goto("/demo");
  const mode = (text) =>
    page.getByRole("button", { name: text, exact: true }).tap();
  const device = page.locator(".device");
  const status = page.locator(".autoStatus");
  await mode("自動");
  await expect(status).toContainText("センサーを確認中");
  expect(await page.evaluate(() => window.authorizations)).toBe(1);
  await page
    .locator(".screen")
    .dispatchEvent("pointerdown", { pointerId: 818, pointerType: "touch" });
  await expect(status).toContainText("3/3");
  await expect(device).toHaveAttribute("data-side", "fixed");
  await page
    .locator(".screen")
    .dispatchEvent("pointercancel", { pointerId: 818, pointerType: "touch" });
  await expect(device).toHaveAttribute("data-side", "right");
  await page.evaluate(() => (window.sign = -1));

  await expect(device).toHaveAttribute("data-side", "left");
  await page.locator("select").selectOption("6");
  await expect(device).toHaveAttribute("data-side", "left");
  await mode("右手");
  await expect(status).toHaveCount(0);
  await expect(device).toHaveAttribute("data-side", "right");
});
test("許可拒否時は自動で動かさない", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "DeviceMotionEvent", {
      value: { requestPermission: async () => "denied" },
    }),
  );
  await page.goto("/demo");
  await page.getByText("自動", { exact: true }).tap();
  await expect(page.locator(".autoStatus")).toContainText("拒否");
  await expect(page.locator(".device")).toHaveAttribute("data-side", "fixed");
});

test("自動のまま未受信から約36Hzの受信に復帰する", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "DeviceMotionEvent", {
      value: { requestPermission: async () => "granted" },
    }),
  );
  await page.goto("/demo");
  await page.getByText("自動", { exact: true }).tap();
  await expect(page.locator(".autoStatus")).toContainText("未受信");
  await page.evaluate(() => {
    setInterval(
      () =>
        window.dispatchEvent(
          Object.assign(new Event("devicemotion"), {
            acceleration: { x: 0, y: 0, z: 0 },
            accelerationIncludingGravity: { x: 8, y: 0, z: 0 },
            rotationRate: { alpha: 0, beta: 0, gamma: 0 },
          }),
        ),
      28,
    );
  });
  await expect(page.locator(".device")).toHaveAttribute("data-side", "right", {
    timeout: 7000,
  });
});
