import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const profile = "/players/minh-hai?year=2026";
const draft = "/matches/40000000-0000-4000-8000-000000000099";

test("dashboard feedback styling highlights metrics, podium rank colors, and footer admin entry", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?year=2026");
  await expect(page.getByRole("heading", { name: "Mùa giải 2026" })).toBeVisible();
  await expect(page.locator(".season-hero .stats-metrics > div")).toHaveCount(3);
  await expect(page.locator(".season-hero .stats-metrics > div").first()).toHaveCSS("border-color", "rgba(255, 255, 255, 0.267)");
  await expect(page.locator(".season-hero")).not.toHaveCSS("background-color", await page.locator(".club-header").evaluate((element) => getComputedStyle(element).backgroundColor));
  await expect(page.locator(".season-hero")).not.toContainText("Cầu thủ");
  await expect(page.locator(".club-logo")).toBeVisible();
  expect(await page.locator(".club-header").evaluate((element) => getComputedStyle(element, "::after").content)).toBe("none");
  expect(await page.locator(".season-hero .stats-metrics").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length)).toBe(3);
  await expect(page.locator(".club-header").getByRole("link", { name: "Quản trị" })).toHaveCount(0);
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Quản trị viên" })).toHaveAttribute("href", "/admin/login");
  await expect(page.getByRole("region", { name: "Đội hình Block F", exact: true }).getByRole("link", { name: "Xem tất cả đội hình block f" })).toBeVisible();
  await expect(page.locator("main a.player-card")).toHaveCount(0);

  const colors = await page.locator(".public-shell").evaluate((shell) => [1, 2, 3].map((rank) => {
    const step = document.createElement("span");
    step.className = `podium-step rank-${rank}`;
    shell.append(step);
    const color = getComputedStyle(step).backgroundColor;
    step.remove();
    return color;
  }));
  expect(colors).toEqual(["rgb(201, 164, 92)", "rgb(201, 209, 204)", "rgb(189, 128, 83)"]);
});

test("anonymous dashboard and directory lead to a real player profile", async ({ page }) => {
  await page.goto("/?year=2026");
  await expect(page.getByRole("heading", { name: "Mùa giải 2026" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vua phá lưới" })).toBeVisible();
  await expect(page.getByText("12/12/2026", { exact: false }).first()).toBeVisible();

  const navigation = page.getByRole("navigation", { name: "Điều hướng chính" });
  await navigation.getByRole("link", { name: "Cầu thủ" }).click();
  await expect(page.getByRole("heading", { name: "Đội hình Block F" })).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Tìm tên hoặc số áo" });
  await search.fill("minh hai");
  await search.press("Enter");
  await expect(page).toHaveURL(/q=minh\+hai/);
  await expect(page.getByRole("link", { name: /Minh Hải/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Mạnh Messi/ })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Lọc theo vị trí" }).getByRole("link", { name: "TV" }).click();
  await expect(page).toHaveURL(/position=midfielder/u);
  await expect(page).toHaveURL(/q=minh\+hai/u);
  await search.fill("16");
  await page.getByRole("button", { name: "Tìm", exact: true }).click();
  await page.getByRole("link", { name: /Minh Hải/ }).click();
  await expect(page.getByRole("heading", { name: "Minh Hải", exact: true })).toBeVisible();
});

test("all player tabs, season and month are URL-backed across reloads", async ({ page }) => {
  await page.goto(profile);
  const tabs = page.getByRole("navigation", { name: "Thống kê cầu thủ" });
  await expect(page.getByRole("heading", { name: "Phong độ gần đây" })).toBeVisible();
  await page.getByLabel("Tháng", { exact: true }).selectOption("02");
  await expect(page).toHaveURL(/month=02/);
  await tabs.getByRole("link", { name: "Cá nhân", exact: true }).click();
  await expect(page).toHaveURL(/tab=personal/);
  await expect(page.getByRole("heading", { name: /Thống kê nâng cao|Hiệu suất tấn công/ }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Tháng", { exact: true })).toHaveValue("02");

  await tabs.getByRole("link", { name: "Trận đấu", exact: true }).click();
  await expect(page).toHaveURL(/tab=matches/);
  await expect(page.getByText("28/02/2026", { exact: false }).first()).toBeVisible();
  await page.getByText("Chi tiết", { exact: true }).first().click();
  await expect(page.getByRole("link", { name: "Xem trận đấu", exact: false }).first()).toBeVisible();

  await tabs.getByRole("link", { name: "CAP", exact: true }).click();
  await expect(page).toHaveURL(/tab=captain/);
  await expect(page.getByRole("heading", { name: "So sánh vai trò" })).toBeVisible();
  await page.getByLabel("Mùa giải", { exact: true }).selectOption("2026");
  await expect(page).toHaveURL(/year=2026/);
  await expect(page).toHaveURL(/tab=captain/);
});

test("published match history links to both lineups and excludes drafts", async ({ page }) => {
  await page.goto("/matches?year=2026&month=02");
  await expect(page.getByText("28/02/2026", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("region", { name: "Tháng 2 · 2026" }).getByRole("link", { name: /Chi tiết trận đấu/u }).first()).toBeVisible();
  await expect(page.getByText("06/01/2027", { exact: false })).toHaveCount(0);
  await page.getByRole("link", { name: /Chi tiết trận đấu/i }).first().click();
  await expect(page.getByRole("heading", { name: "Chi tiết trận đấu" })).toBeVisible();
  await expect(page.getByText("Sân Block F", { exact: true })).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(2);
  await expect(page.getByRole("table").nth(0).getByRole("row")).toHaveCount(8);
  await expect(page.getByRole("table").nth(1).getByRole("row")).toHaveCount(8);
  await page.goto("/matches/40000000-0000-4000-8000-000000000051?year=2026");
  await expect(page.locator(".match-score-card").getByText("Hòa", { exact: true })).toBeVisible();
  await page.goto(draft);
  await expect(page.getByText(/Không tìm thấy|Trang không tồn tại/).first()).toBeVisible();
  await expect(page.getByText("Ghi chú quản trị thử nghiệm")).toHaveCount(0);
  await page.goto("/matches?year=2027&month=03");
  await expect(page.getByText("Chưa có trận đấu trong kỳ.")).toBeVisible();
});

test("both leaderboard tabs share period filters and show seeded standings", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/leaderboards?year=2026&tab=players");
  await expect(page.getByRole("heading", { name: "Bảng xếp hạng" })).toBeVisible();
  const players = page.getByRole("table", { name: "Xếp hạng cầu thủ" });
  const playerRanks = players.locator("tbody tr td:first-child");
  await expect(players.getByRole("columnheader", { name: "Hạng", exact: true })).toBeVisible();
  await expect(playerRanks.nth(12)).toHaveText("13");
  await expect(playerRanks).toHaveText(Array.from({ length: await playerRanks.count() }, (_, index) => String(index + 1)));
  await expect(page.locator(".podium-step")).toHaveText(["2", "1", "3"]);
  await players.getByRole("row").nth(3).getByRole("link").click();
  await expect(page.getByText("Hạng 3 ghi bàn trong kỳ", { exact: true })).toBeVisible();
  await page.goBack();
  await page.getByLabel("Sắp xếp theo").selectOption("assists");
  await expect(page).toHaveURL(/metric=assists/u);
  await expect(players.getByRole("columnheader", { name: "KT" })).toHaveAttribute("aria-sort", "descending");
  await page.getByRole("link", { name: /Đội trưởng/ }).first().click();
  await expect(page).toHaveURL(/tab=captains/);
  const captains = page.getByRole("table", { name: "Xếp hạng đội trưởng" });
  await expect(captains.getByRole("cell", { name: "100%", exact: true }).first()).toHaveCSS("white-space", "nowrap");
  const captainRanks = captains.locator("tbody tr td:first-child");
  await expect(captainRanks.nth(12)).toHaveText("13");
  await expect(captainRanks).toHaveText(Array.from({ length: await captainRanks.count() }, (_, index) => String(index + 1)));
  await page.getByLabel("Tháng", { exact: true }).selectOption("03");
  await expect(page).toHaveURL(/month=03/);
  await expect(page.getByRole("table").getByRole("row").nth(1)).toBeVisible();
});

test("CAP lists official players with consecutive row numbers even in a period with no CAP appearances", async ({ page }) => {
  await page.goto("/leaderboards?year=2099&tab=captains");
  const rows = page.getByRole("table", { name: "Xếp hạng đội trưởng" }).locator("tbody tr");
  await expect(rows.nth(2)).toBeVisible();
  const firstRows = await rows.evaluateAll((entries) => entries.slice(0, 3).map((row) => {
    const cells = row.querySelectorAll("td");
    return { rank: cells[0].textContent?.trim(), appearances: cells[2].textContent?.trim(), winRate: cells[6].textContent?.trim() };
  }));
  expect(firstRows).toHaveLength(3);
  for (const [index, row] of firstRows.entries()) {
    expect(row.rank).toBe(String(index + 1));
    expect(row.appearances).toBe("0");
    expect(row.winRate).toBe("—");
  }
});

test("dashboard highlights goalkeepers for the selected season", async ({ page }) => {
  await page.goto("/?year=2026");
  const keepers = page.getByRole("region", { name: "GK xuất sắc" });
  await expect(keepers.getByRole("link").first()).toBeVisible();
  const ranks = (await keepers.getByRole("link").allTextContents()).map((row) => {
    const cleanSheets = row.match(/(\d+) trận giữ sạch lưới/u)?.[1];
    const concededRate = row.match(/(\d+\.\d+) bàn\/trận/u)?.[1];
    return { cleanSheets: Number(cleanSheets), concededRate: Number(concededRate) };
  });
  for (const { cleanSheets, concededRate } of ranks) {
    expect(cleanSheets).toBeGreaterThanOrEqual(0);
    expect(concededRate).toBeGreaterThanOrEqual(0);
  }
  expect(ranks).toEqual([...ranks].sort((a, b) => b.cleanSheets - a.cleanSheets || a.concededRate - b.concededRate));
});

test("empty periods and unknown players render friendly states", async ({ page, request }) => {
  await page.goto("/matches?year=2027&month=12");
  await expect(page.getByText("Chưa có trận đấu trong kỳ.")).toBeVisible();
  const missing = await request.get("/players/does-not-exist");
  expect(await missing.text()).toMatch(/Không tìm thấy|Trang không tồn tại/);
  await page.goto(profile);
  await expect(page.getByRole("heading", { name: "Minh Hải", exact: true })).toBeVisible();
});

test("public directory, fixtures and standings work with mobile assistive controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, heading] of [
      ["/players?year=2026", "Đội hình Block F"],
      ["/matches?year=2026&month=02", "Lịch sử trận đấu"],
    ["/matches/40000000-0000-4000-8000-000000000010", "Chi tiết trận đấu"],
      ["/leaderboards?year=2026&tab=players", "Bảng xếp hạng"],
      ["/leaderboards?year=2026&tab=captains", "Bảng xếp hạng"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    if (path.startsWith("/players")) {
      const columns = await page.locator(".roster-grid").first().evaluate((grid) => getComputedStyle(grid).gridTemplateColumns.split(" ").length);
      expect(columns).toBe(2);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
  }
});

test("public grids and tables contain long names and large values at all supported widths", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const longName = "Nguyễn Hoàng Minh Phúc Quang Thiện Trường Giang";
  for (const [path, selector] of [
    ["/players?year=2026", ".player-card h3"],
    [profile, ".player-hero h2"],
    ["/matches?year=2026", ".score-team-name small"],
    ["/matches/40000000-0000-4000-8000-000000000010", ".stat-table tbody a span"],
    ["/leaderboards?year=2026&metric=assists", ".standings-table tbody a"],
    ["/leaderboards?year=2026&tab=captains", ".standings-table tbody a"],
  ]) {
    await page.goto(path);
    const label = page.locator(selector).first();
    await expect(label).toBeVisible();
    await label.evaluate((element, text) => { element.textContent = text; }, longName);
    const score = page.locator(".score").first();
    if (await score.count()) await score.evaluate((element) => {
      element.classList.add("score-compact");
      element.textContent = "2147483647 : 2147483647";
    });
    for (const width of [360, 390, 430, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${width}px`).toBeLessThanOrEqual(width);
      expect(await label.evaluate((element) => element.scrollWidth <= element.clientWidth), `${path} label at ${width}px`).toBe(true);
    }
  }
});

for (const width of [360, 390, 430, 768, 1024, 1440]) {
  test(`dashboard and profile render without overflow at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 960 });
    for (const [name, url, heading] of [
      ["dashboard", "/?year=2026", "Mùa giải 2026"],
      ["profile", profile, "Minh Hải"],
    ] as const) {
      await page.goto(url);
      await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const navigation = page.getByRole("navigation", { name: "Điều hướng chính" });
      await expect(navigation).toBeInViewport();
      await expect(navigation).toHaveCSS("position", width < 768 ? "fixed" : "static");
      for (const link of await navigation.getByRole("link").all()) {
        expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      }
      const file = `${name}-${width}.png`;
      const path = info.outputPath(file);
      await page.screenshot({ path, fullPage: true, animations: "disabled" });
      await info.attach(file, { path, contentType: "image/png" });
      if (process.env.CAPTURE_RELEASE_VISUALS === "1") {
        await mkdir("docs/execution/visuals", { recursive: true });
        await page.screenshot({ path: `docs/execution/visuals/${file}`, fullPage: true, animations: "disabled" });
      }
      if (width === 390 || width === 1440) {
        const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
        const failures = results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }));
        expect(failures).toEqual([]);
      }
    }
    if (width === 390) {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: /Đến nội dung chính|Bỏ qua/i }).first()).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator("#main-content")).toBeFocused();
    }
  });
}
