import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
test("アプリごとの操作位置とコンテンツの維持", async ({ page }, info) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/demo");
  const button = (name) => page.getByRole("button", { name, exact: true });
  for (const [i, [action, content]] of [
    ["いいね", ".instaPhoto"],
    ["再生", ".film"],
    ["送信", ".chat section"],
    ["再生", ".album"],
    ["経路", ".mapCanvas"],
    ["カートに入れる", ".product"],
  ].entries()) {
    await page.locator("select").selectOption(String(i));
    await button("固定").tap();
    const anchor = page.locator(content);
    const before = await anchor.boundingBox();
    await page.screenshot({ path: info.outputPath("app" + i + ".png") });
    const x = [];
    for (const side of ["左手", "右手"]) {
      await button(side).tap();
      const box = await button(action).boundingBox();
      x.push(box.x + box.width / 2);
      expect(await anchor.boundingBox()).toEqual(before);
      expect(
        await page.locator(".screen").evaluate((el) => el.scrollWidth),
      ).toBe(390);
    }
    expect(x[1] - x[0]).toBeGreaterThan(60);
    await button(action).tap();
    await button("左手").tap();
    if (i === 0)
      await expect(button(action)).toHaveAttribute("aria-pressed", "true");
    if (i === 1 || i === 3) await expect(button("一時停止")).toBeVisible();
    if (i === 2)
      await expect(page.locator(".mine").last()).toContainText("いいね！");
    if (i === 4) await expect(button("経路")).toHaveText("終了");
    if (i === 5) await expect(button("カート 1")).toBeVisible();
  }
  expect(errors).toEqual([]);
});
test("リールの切り替えと操作状態", async ({ page }, info) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "リールを開く" }).tap();
  const clips = page.locator(".reel");
  const like = clips.first().getByRole("button", { name: "いいね" });
  await like.tap();
  const fixed = await like.boundingBox();
  await page.getByText("左手", { exact: true }).tap();
  const left = await like.boundingBox();
  expect(left.x).toBeLessThan(60);
  expect(left.y).toBeGreaterThan(fixed.y);
  await page.getByText("右手", { exact: true }).tap();
  expect((await like.boundingBox()).x).toBeGreaterThan(300);
  await expect(like).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({ path: info.outputPath("reel.png") });
  await clips.nth(1).scrollIntoViewIfNeeded();
  await expect(clips.nth(1)).toBeInViewport({ ratio: 0.9 });
  await clips.nth(1).getByRole("button", { name: "一時停止" }).tap();
  await expect(
    clips.nth(1).getByRole("button", { name: "再生" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "フィードに戻る" }).tap();
  await expect(page.locator(".instaPhoto")).toBeVisible();
});
