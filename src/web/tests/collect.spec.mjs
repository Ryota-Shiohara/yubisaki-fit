import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });
async function open(page, task) {
  await page.goto("/");
  await page.getByText("データ収集").click();
  await page.getByPlaceholder("P01").fill("P02");
  await page.getByPlaceholder("iPhone 15").fill("test");
  await page.getByPlaceholder("iOS 18").fill("test");
  await page.getByRole("button", { name: "右手", exact: true }).click();
  await page.getByRole("button", { name: task }).click();
  await page.getByRole("checkbox").check();
  await page.getByText("右手で収集開始").click();
}
async function download(page) {
  const event = page.waitForEvent("download");
  await page.getByText("JSONを保存").click();
  const file = await event;
  return JSON.parse(readFileSync(await file.path(), "utf8"));
}
test("タップ失敗と成功、センサーと匿名ラベルを保存", async ({ page }) => {
  await open(page, "タップ");
  await page.locator(".tap div:not([data-goal])").first().waitFor();
  await page.locator("[data-goal]").waitFor();
  await page.evaluate(() => {
    window.dispatchEvent(
      Object.assign(new Event("devicemotion"), {
        acceleration: { x: 0, y: 2 },
      }),
    );
    window.dispatchEvent(
      Object.assign(new Event("deviceorientation"), { alpha: 30 }),
    );
  });
  await page.locator(".tap div:not([data-goal])").first().tap();
  await expect(page.getByText("もう一度")).toBeVisible();
  await page.locator("[data-goal]").tap();
  await expect(page.getByText(/1 \/ 60/)).toBeVisible();
  await page.getByText("中止・保存へ").click();
  const d = await download(page);
  expect(d.metadata).toMatchObject({
    hand: "RIGHT",
    participantId: "P02",
    status: "interrupted",
  });
  expect(d.trials[0].reason).toBe("miss");
  expect(d.trials[1].success).toBe(true);
  expect(d.trials[0].target).toBe(d.trials[1].target);
  expect(d.touch.map((x) => x.type)).toEqual([
    "pointerdown",
    "pointerup",
    "pointerdown",
    "pointerup",
  ]);
  expect(d.motion.some((r) => r.acceleration.join() === "0,2,")).toBe(true);
  expect(d.orientation.some((r) => r.v[0] === 30)).toBe(true);
});
test("持ち替えは左右ラベルから除外", async ({ page }) => {
  await open(page, "持ち替え");
  for (let i = 0; i < 4; i++) await page.getByText("持ち替え完了").tap();
  await expect(page.getByText("収集完了")).toBeVisible();
  const d = await download(page);
  expect(d.trials.map((t) => t.to)).toEqual(["LEFT", "RIGHT", "LEFT", "RIGHT"]);
  expect(
    d.trials.every((t) => t.hand === null && t.confirmedAt >= t.start),
  ).toBe(true);
});
test("自由操作でお気に入りとスクロールを記録", async ({ page }) => {
  await open(page, "自由操作");
  await page.getByText("海沿いの遊歩道").tap();
  await page.locator(".feed").evaluate((el) => (el.scrollTop = 150));
  await page.getByText("中止・保存へ").click();
  const d = await download(page);
  expect(d.actions.map((a) => a.type)).toContain("like");
  expect(d.actions.map((a) => a.type)).toContain("scroll");
});
test("スワイプで指定された方向へ進む", async ({ page }) => {
  await open(page, "スワイプ");
  const arrow = await page.locator("[data-goal]").innerText();
  const [dx, dy] = { "↑": [0, -80], "→": [80, 0], "↓": [0, 80], "←": [-80, 0] }[
    arrow
  ];
  const b = await page.locator(".arena").boundingBox();
  const x = b.x + b.width / 2,
    y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByText(/1 \/ 40/)).toBeVisible();
  await page.getByText("中止・保存へ").click();
  const d = await download(page);
  expect(d.trials[0].success).toBe(true);
  expect(d.touch.some((t) => t.type === "pointermove")).toBe(true);
});
test("静止20秒の完了と保存", async ({ page }, testInfo) => {
  test.setTimeout(50000);
  await open(page, "静止");
  await expect(page.getByText("収集完了")).toBeVisible({ timeout: 30000 });
  const event = page.waitForEvent("download");
  await page.getByText("JSONを保存").click();
  const file = await event;
  const path = testInfo.outputPath("session-smoke.json");
  await file.saveAs(path);
  const d = JSON.parse(readFileSync(path, "utf8"));
  expect(d.trials[0].end - d.trials[0].start).toBeGreaterThanOrEqual(20000);
});
test("2件の共有、キャンセル、ZIPと別参加者への切替", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", {
      value: ({ files }) =>
        !window.zipOnly || files[0].type === "application/zip",
    });
    Object.defineProperty(navigator, "share", {
      value: async ({ files }) => {
        window.sent = files;
        if (!window.retry) {
          window.retry = true;
          throw new DOMException("cancel", "AbortError");
        }
      },
    });
  });
  await open(page, "タップ");
  await page.getByText("中止・保存へ").click();
  await page.getByText("選択した1件を共有").click();
  await expect(page.getByText("共有をキャンセルしました。")).toBeVisible();
  await page.getByText("次の収集へ").click();
  await page.getByPlaceholder("P01").fill("P03");
  await page.locator(".consent input").check();
  page.once("dialog", (d) => d.accept());
  await page.getByText("右手で収集開始").click();
  await expect(page.getByText("記録をクリア")).toBeVisible();
  await page.getByPlaceholder("P01").fill("P02");
  await page.getByRole("button", { name: /スワイプ/ }).click();
  await page.locator(".consent input").check();
  await page.getByText("右手で収集開始").click();
  await page.getByText("中止・保存へ").click();
  await page.getByText("選択した2件を共有").click();
  const tasks = await page.evaluate(() =>
    Promise.all(
      window.sent.map(async (f) => JSON.parse(await f.text()).metadata.task),
    ),
  );
  expect(tasks).toEqual(["tap", "swipe"]);
  await page.evaluate(() => (window.zipOnly = true));
  await page.getByText("選択した2件を共有").click();
  expect(await page.evaluate(() => window.sent[0].type)).toBe(
    "application/zip",
  );
  await page.locator(".sharePanel input").first().uncheck();
  await expect(page.getByText("選択した1件を共有")).toBeVisible();
});
