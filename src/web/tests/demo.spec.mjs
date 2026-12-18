import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });
test("6アプリの左右配置と操作", async ({ page }, info) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByText(/片手操作デモ/).tap();
  const action = page.locator(".dock button").first();
  const mode = async (name) => page.locator(".switcher").getByText(name).tap();
  const center = async () => {
    const b = await action.boundingBox();
    return b.x + b.width / 2;
  };
  for (let i = 0; i < 6; i++) {
    await page.locator(".picker select").selectOption(String(i));
    await mode("固定");
    const fixed = await center();
    await mode("左手");
    expect(await center()).toBeLessThan(fixed);
    await action.tap();
    await mode("右手");
    expect(await center()).toBeGreaterThan(260);
    if (i === 0) await expect(action).toHaveAttribute("aria-pressed", "true");
    if (i === 1 || i === 3) await expect(action).toHaveText("停止");
    if (i === 2) await expect(page.locator(".mine")).toHaveText("いいね！");
    if (i === 4) await expect(page.getByText(/徒歩 8/)).toBeVisible();
    if (i === 5) await expect(page.getByText("カート 1")).toBeVisible();
    await page.locator(".dock button").nth(1).tap();
    await page.screenshot({ path: info.outputPath("demo" + i + ".png") });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(375);
  }
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.getByRole("button", { name: "Instagram" }).click();
  await page.screenshot({ path: info.outputPath("desktop.png") });
  expect(errors).toEqual([]);
});
