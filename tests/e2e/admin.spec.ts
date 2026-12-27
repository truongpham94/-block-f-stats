import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import ExcelJS from "exceljs";
import type { Database } from "../../src/types/database.types";

const admin = { email: "admin@blockf.test", password: "BlockF-local-2027!" };
const viewer = { email: "viewer@blockf.test", password: "BlockF-review-2027!" };
const fixtureDate = "2027-04-23";
const minhHai = "20000000-0000-4000-8000-000000000001";
const report = "/admin/reports/download?year=2027&month=02";
const avatar = {
  name: "avatar.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGPgtNX9DwACOQFzyy/UsAAAAABJRU5ErkJggg==", "base64"),
};

function localApi() {
  const api = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (api !== "http://127.0.0.1:54321" || !publishableKey) throw new Error("Expected the disposable test Supabase API.");
  return { api, publishableKey };
}

function testClient() {
  const { api, publishableKey } = localApi();
  return createClient<Database>(api, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function signIn(page: Page, credentials = admin) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(credentials.email);
  await page.getByLabel("Mật khẩu").fill(credentials.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
}

async function readMatchStatistics() {
  const result = await testClient().rpc("stats_players", { from_date: fixtureDate, to_date: fixtureDate });
  expect(result.error).toBeNull();
  const row = result.data?.find(({ player_id }) => player_id === minhHai);
  if (!row) throw new Error("Expected a seeded player in the stats RPC.");
  return { appearances: row.appearances, goals: row.goals };
}

test("unauthenticated visitors and authenticated nonmembers cannot use admin routes or match writes", async ({ context, page, request, baseURL }) => {
  const response = await request.get(report);
  expect(response.status()).toBe(401);
  expect(response.headers()["cache-control"]).toContain("no-store");

  await page.goto("/admin/matches/new");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { name: "Quản trị Block F" })).toBeVisible();

  const matchId = randomUUID();
  const emptyDraft = {
    id: matchId,
    played_on: fixtureDate,
    status: "draft",
    teams: ["red", "blue"].map((color) => ({ color, score: 0, own_goals_received: 0, captain_id: null, players: [] })),
  };
  const rejectedAnonymous = await testClient().rpc("save_match", { payload: emptyDraft });
  expect(rejectedAnonymous.error?.code).toBe("42501");

  await signIn(page, viewer);
  await expect(page.locator("#admin-content").getByRole("alert")).toHaveText("Tài khoản này chưa có quyền quản trị Block F.");

  const { api, publishableKey } = localApi();
  const nonmember = createServerClient<Database>(api, publishableKey, {
    cookies: {
      getAll: () => [],
      setAll: async (cookies) => {
        if (!baseURL) throw new Error("Test server URL is missing.");
        await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
      },
    },
  });
  const viewerSignIn = await nonmember.auth.signInWithPassword(viewer);
  expect(viewerSignIn.error).toBeNull();

  const forbidden = await context.request.get(report);
  expect(forbidden.status()).toBe(403);
  await page.goto("/admin/players");
  await expect(page).toHaveURL(/reason=forbidden/);

  const rejectedViewer = await nonmember.rpc("save_match", { payload: emptyDraft });
  expect(rejectedViewer.error?.message).toBe("admin_required");
});

test("administrator creates, uploads and updates a player at mobile width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await expect(page.getByRole("heading", { name: "Bảng điều khiển" })).toBeVisible();

  const violations = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations.violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.getByRole("link", { name: "Quản lý cầu thủ" }).click();
  await page.getByRole("link", { name: "Thêm cầu thủ" }).click();

  const unique = randomUUID().slice(0, 8);
  const name = `Cầu thủ thử ${unique}`;
  const editedName = `=2+2 ${unique}`;
  await page.getByLabel("Tên cầu thủ").fill(name);
  await page.getByLabel("Số áo").fill("37");
  await page.getByLabel("Vị trí").selectOption("defender");
  await page.getByLabel("Khách mời").check();
  const widePortrait = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 240;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#00f";
    context.fillRect(0, 0, 640, 240);
    context.fillStyle = "#f00";
    context.fillRect(0, 0, 213, 240);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  const chooserPromise = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Chọn ảnh", exact: true }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles({ ...avatar, buffer: Buffer.from(widePortrait, "base64") });
  const cropDialog = page.getByRole("dialog", { name: "Canh ảnh đại diện" });
  const cropFrame = cropDialog.getByRole("group", { name: "Vị trí ảnh" });
  const zoom = cropDialog.getByRole("slider", { name: "Thu phóng" });
  await expect(cropFrame).toBeVisible();
  for (const width of [360, 390, 430, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await cropDialog.evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const cropViolations = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(cropViolations.violations).toEqual([]);
  await zoom.fill("1.5");
  await expect(zoom).toHaveAttribute("aria-valuetext", "150%");
  await cropFrame.press("ArrowRight");
  await expect(cropFrame.locator("img")).toHaveAttribute("style", /left:\s*52%/u);
  const frame = await cropFrame.boundingBox();
  if (!frame) throw new Error("Expected a visible crop frame.");
  await page.mouse.move(frame.x + frame.width * 0.1, frame.y + frame.height / 2);
  await page.mouse.down();
  await page.mouse.move(frame.x + frame.width * 0.92, frame.y + frame.height / 2, { steps: 8 });
  await page.mouse.up();
  await cropDialog.getByRole("button", { name: "Dùng ảnh này" }).click();
  const preview = page.getByRole("img", { name: "Xem trước ảnh đại diện" });
  await expect(preview).toBeVisible();
  const previewSrc = await preview.getAttribute("src");
  if (!previewSrc) throw new Error("Expected a cropped preview URL.");
  const pixels = await preview.evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, image.naturalWidth / 2, image.naturalHeight / 2, 1, 1, 0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data];
  });
  expect(pixels).toEqual([255, 0, 0, 255]);
  await page.getByRole("button", { name: "Canh lại" }).click();
  await expect(zoom).toHaveValue("1.5");
  await zoom.press("End");
  await page.keyboard.press("Escape");
  await expect(cropDialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Canh lại" })).toBeFocused();
  await expect(preview).toHaveAttribute("src", previewSrc);
  const previewBytes = await preview.evaluate(async (image: HTMLImageElement) => [...new Uint8Array(await (await fetch(image.src)).arrayBuffer())]);

  await page.getByRole("button", { name: "Lưu cầu thủ" }).click();
  await expect(page.locator("#admin-content").getByRole("status")).toHaveText("Đã lưu cầu thủ.");

  const newRow = page.getByRole("listitem").filter({ hasText: name });
  await expect(newRow).toContainText("Khách mời");
  await expect(newRow).toContainText("#37 · Hậu vệ");
  const guestRecord = await testClient().from("players").select("is_guest").eq("name", name).single();
  expect(guestRecord.data?.is_guest).toBe(true);
  const uploadedImage = newRow.locator("img");
  await expect.poll(() => uploadedImage.evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight])).toEqual([512, 512]);
  const oldAvatar = await uploadedImage.getAttribute("src");
  if (!oldAvatar) throw new Error("Expected an avatar public URL.");
  const uploadedAvatar = await page.request.get(oldAvatar);
  expect(uploadedAvatar.ok()).toBe(true);
  expect(await uploadedAvatar.body()).toEqual(Buffer.from(previewBytes));

  await page.goto(`/players?year=2026&q=${encodeURIComponent(name)}`);
  const portrait = page.locator(".player-card").filter({ hasText: name }).locator(".avatar");
  const publicImage = portrait.locator("img");
  await expect(publicImage).toHaveAttribute("src", oldAvatar);
  await expect.poll(() => publicImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(512);
  await page.route(oldAvatar, (route) => route.abort());
  await page.reload();
  await expect(publicImage).toHaveAttribute("hidden", "");
  await expect(portrait.locator("span")).toHaveText(/\S/u);
  await expect(portrait.locator("span")).toBeVisible();
  await page.unroute(oldAvatar);

  await page.goto("/admin/players");
  await newRow.getByRole("link", { name: "Sửa", exact: false }).click();
  await page.getByLabel("Tên cầu thủ").fill(editedName);
  await page.getByLabel("Số áo").fill("38");
  await page.getByLabel("Đang hoạt động").uncheck();
  await page.getByLabel("Gỡ ảnh hiện tại").check();
  await page.getByRole("button", { name: "Lưu cầu thủ" }).click();
  await expect(page.locator("#admin-content").getByRole("status")).toHaveText("Đã lưu cầu thủ.");

  const editedRow = page.getByRole("listitem").filter({ hasText: editedName });
  await expect(editedRow).toContainText("#38 · Hậu vệ · Đã ngừng hoạt động");
  await expect(editedRow.locator("img")).toHaveCount(0);
  expect((await page.request.get(oldAvatar)).ok()).toBe(false);

  await page.goto("/admin/reports?year=2026&month=02");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("link", { name: "Tải Excel (.xlsx)" }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("Block_F_2026-02.xlsx");
  const path = await download.path();
  if (!path) throw new Error("Expected a workbook download.");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path);
  expect(workbook.worksheets.map(({ name }) => name)).toEqual(["Cầu thủ", "Đội trưởng", "Trận đấu", "Tham gia"]);

  const players = workbook.getWorksheet("Cầu thủ");
  let exportedGuest: ExcelJS.Row | undefined;
  if (players) {
    for (let rowNumber = 2; rowNumber <= players.rowCount; rowNumber += 1) {
      const row = players.getRow(rowNumber);
      if (row.getCell(1).value === editedName) exportedGuest = row;
    }
  }
  expect(exportedGuest?.getCell(2).value).toBe("Khách mời");
  expect(exportedGuest?.getCell(1).value).toBe(editedName);
  expect(exportedGuest?.getCell(1).type).toBe(ExcelJS.ValueType.String);

  const exportedCaptains: string[][] = [];
  workbook.getWorksheet("Đội trưởng")?.eachRow((row, index) => {
    if (index > 1 && typeof row.getCell(2).value === "number") {
      exportedCaptains.push([row.getCell(2).text, row.getCell(1).text]);
    }
  });
  expect(exportedCaptains.length).toBeGreaterThan(1);
  await page.goto("/leaderboards?year=2026&month=02&tab=captains");
  const captainRows = page.getByRole("table", { name: "Xếp hạng đội trưởng" }).locator("tbody tr");
  await expect(captainRows.first()).toBeVisible();
  const publicCaptains = await captainRows.evaluateAll((rows, count) => rows.slice(0, count).map((row) =>
    Array.from(row.querySelectorAll("td")).slice(0, 2).map((cell) => cell.textContent?.trim()),
  ), exportedCaptains.length);
  expect(exportedCaptains).toEqual(publicCaptains);
});

test("administrator archives and restores a player without losing a lineup or avatar", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await expect(page.getByRole("heading", { name: "Bảng điều khiển" })).toBeVisible();
  await page.goto("/admin/players?edit=new");

  const name = `Cầu thủ thử xóa ${randomUUID().slice(0, 8)}`;
  await page.getByLabel("Tên cầu thủ").fill(name);
  await page.getByLabel("Tệp ảnh đại diện").setInputFiles(avatar);
  await page.getByRole("button", { name: "Dùng ảnh này" }).click();
  await page.getByRole("button", { name: "Lưu cầu thủ" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu cầu thủ.");

  const client = testClient();
  const { data: player, error } = await client.from("players").select("id,slug,avatar_path").eq("name", name).single();
  expect(error).toBeNull();
  if (!player?.avatar_path) throw new Error("Expected the player to have an uploaded avatar.");
  const imageUrl = client.storage.from("avatars").getPublicUrl(player.avatar_path).data.publicUrl;
  expect((await page.request.get(imageUrl)).ok()).toBe(true);

  await page.getByRole("link", { name: `Sửa ${name}` }).click();
  const trigger = page.getByRole("button", { name: `Xóa ${name}` });
  const dialog = page.getByRole("dialog", { name: "Xóa cầu thủ?" });
  const confirm = dialog.getByRole("button", { name: "Xóa cầu thủ", exact: true });
  await trigger.focus();
  await trigger.press("Enter");
  await expect(dialog).toContainText(name);
  await expect(dialog.getByRole("button", { name: "Hủy", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  const signInResult = await client.auth.signInWithPassword(admin);
  expect(signInResult.error).toBeNull();
  const draftId = randomUUID();
  const draft = await client.rpc("save_match", { payload: {
    id: draftId,
    played_on: fixtureDate,
    status: "draft",
    teams: [
      { color: "red", score: 0, own_goals_received: 0, players: [{ player_id: player.id, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 }] },
      { color: "blue", score: 0, own_goals_received: 0, players: [] },
    ],
  } });
  expect(draft.error).toBeNull();

  try {
    await trigger.click();
    await confirm.click();
    await expect(page).toHaveURL(/\/admin\/players\?status=deleted$/);
    await expect(page.getByRole("status")).toHaveText("Đã chuyển cầu thủ vào mục Đã xóa.");
    await expect(trigger).toHaveCount(0);
    expect((await page.request.get(imageUrl)).ok()).toBe(true);

    await page.goto(`/players?q=${encodeURIComponent(name)}`);
    await expect(page.getByRole("link", { name, exact: true })).toHaveCount(0);
    await page.goto(`/players/${player.slug}`);
    await expect(page.getByRole("heading", { name: "Không tìm thấy trang" })).toBeVisible();

    await page.goto("/admin/matches/new");
    await expect(page.getByRole("button", { name: `Đỏ – ${name}`, exact: true })).toHaveCount(0);
    await page.goto(`/admin/matches/${draftId}/edit`);
    await expect(page.getByRole("button", { name: `Đỏ – ${name}`, exact: true })).toHaveAttribute("aria-pressed", "true");

    await page.goto("/admin/players");
    await page.getByRole("link", { name: "Đã xóa", exact: true }).click();
    await page.getByRole("button", { name: `Khôi phục ${name}` }).click();
    await page.getByRole("dialog", { name: "Khôi phục cầu thủ?" }).getByRole("button", { name: "Khôi phục cầu thủ" }).click();
    await expect(page.getByRole("status")).toHaveText("Đã khôi phục cầu thủ.");
    await expect(trigger).toBeVisible();
    await page.goto("/admin/matches/new");
    await expect(page.getByRole("button", { name: `Đỏ – ${name}`, exact: true })).toHaveAttribute("aria-pressed", "false");

    const cleanup = await client.rpc("set_player_deleted", { player_id: player.id, expected_version: 3, deleted: true });
    expect(cleanup.error).toBeNull();
  } finally {
    const removedDraft = await client.rpc("delete_match", { match_id: draftId, expected_version: 1 });
    expect(removedDraft.error).toBeNull();
  }
});

test("administrator validates, drafts, publishes, edits and deletes a match with optimistic concurrency", async ({ context, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await expect(page.getByRole("heading", { name: "Bảng điều khiển" })).toBeVisible();
  await page.getByRole("link", { name: "Nhập kết quả" }).click();

  const venue = `Sân kiểm thử ${randomUUID().slice(0, 8)}`;
  const baseline = await readMatchStatistics();
  const steps = page.getByRole("group", { name: "Các bước nhập trận đấu" });
  const filters = page.getByRole("group", { name: "Lọc cầu thủ theo đội" });
  const search = page.getByRole("searchbox", { name: "Tìm cầu thủ" });
  const minhHaiRed = page.getByRole("button", { name: "Đỏ – Minh Hải", exact: true });
  const manhMessiBlue = page.getByRole("button", { name: "Xanh – Mạnh Messi", exact: true });
  await search.fill("minh hai");
  await expect(manhMessiBlue).toHaveCount(0);
  await minhHaiRed.press("Enter");
  await expect(minhHaiRed).toHaveAttribute("aria-pressed", "true");
  await search.fill("#10");
  await expect(minhHaiRed).toHaveCount(0);
  await manhMessiBlue.click();
  const removeManhMessi = page.getByRole("button", { name: "Bỏ khỏi đội – Mạnh Messi" });
  await removeManhMessi.press("Enter");
  await expect(page.getByRole("button", { name: "Đỏ – Mạnh Messi", exact: true })).toBeFocused();
  await expect(manhMessiBlue).toHaveAttribute("aria-pressed", "false");
  await manhMessiBlue.click();
  await search.clear();
  await filters.getByRole("button", { name: "Xanh 1" }).click();
  await expect(minhHaiRed).toHaveCount(0);
  await expect(manhMessiBlue).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 1280, height: 844 });
  await filters.getByRole("button", { name: "Hai đội" }).click();
  const redTeam = page.getByRole("region", { name: "Đội đỏ", exact: true });
  const blueTeam = page.getByRole("region", { name: "Đội xanh", exact: true });
  await expect(redTeam).toContainText("Minh Hải");
  await expect(blueTeam).toContainText("Mạnh Messi");
  const [redBounds, blueBounds] = await Promise.all([redTeam.boundingBox(), blueTeam.boundingBox()]);
  if (!redBounds || !blueBounds) throw new Error("Expected both team lists to be visible.");
  expect(blueBounds.x).toBeGreaterThan(redBounds.x);
  await page.setViewportSize({ width: 390, height: 844 });
  await filters.getByRole("button", { name: "Tất cả", exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const lineupAccessibility = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(lineupAccessibility.violations).toEqual([]);
  await page.getByRole("button", { name: "Tiếp tục nhập kết quả" }).click();
  await expect(page.getByRole("heading", { name: "Nhập kết quả và thống kê" })).toBeFocused();
  await page.getByLabel("Ngày thi đấu").fill(fixtureDate);
  await page.getByLabel("Sân thi đấu").fill(venue);
  await page.getByLabel("Ghi chú nội bộ").fill("Chỉ quản trị viên xem được");
  await page.getByLabel("Trạng thái").selectOption("published");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Chọn đội trưởng thuộc đội đỏ." })).toBeVisible();
  await expect(steps.getByRole("button", { name: "Chia đội" })).toHaveAttribute("aria-current", "step");

  await steps.getByRole("button", { name: "Nhập kết quả" }).click();
  await expect(page.getByLabel("Ghi chú nội bộ")).toHaveValue("Chỉ quản trị viên xem được");
  await page.getByLabel("Trạng thái").selectOption("draft");
  const minhHaiStats = page.getByRole("group", { name: "Minh Hải", exact: true });
  const extraStats = minhHaiStats.getByText("Thẻ, phút và thủng lưới", { exact: true });
  await expect(page.getByLabel("Thủng lưới của Minh Hải", { exact: true })).toBeHidden();
  await extraStats.click();
  await page.getByLabel("Thủng lưới của Minh Hải", { exact: true }).fill("0");
  await page.getByLabel("Phút thi đấu của Minh Hải", { exact: true }).fill("45");
  await page.getByLabel("Bàn thắng của Minh Hải", { exact: true }).fill("1");
  await expect(page.getByLabel("Tỷ số đội đỏ", { exact: true })).toHaveAccessibleDescription("Đã ghi nhận 1 bàn. Đang dư 1 bàn.");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Tỷ số đội đỏ phải bằng" })).toBeVisible();

  await page.getByLabel("Tỷ số đội đỏ", { exact: true }).fill("1");
  await expect(page.getByLabel("Tỷ số đội đỏ", { exact: true })).toHaveAccessibleDescription("Đã ghi nhận 1 bàn.");
  await page.getByRole("button", { name: "Về chia đội" }).click();
  await search.fill("minh hai");
  await page.getByRole("button", { name: "Chọn CAP – Minh Hải" }).click();
  await expect(page.getByRole("button", { name: "Bỏ CAP – Minh Hải" })).toBeVisible();
  await page.getByRole("button", { name: "Xanh – Minh Hải" }).click();
  await expect(filters.getByRole("button", { name: "Xanh 2" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Chọn CAP – Minh Hải" })).toBeVisible();
  await minhHaiRed.click();
  await steps.getByRole("button", { name: "Nhập kết quả" }).click();
  await expect(page.getByLabel("Bàn thắng của Minh Hải", { exact: true })).toHaveValue("1");
  await extraStats.click();
  await expect(page.getByLabel("Phút thi đấu của Minh Hải", { exact: true })).toHaveValue("45");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu kết quả và cập nhật thống kê.");
  const row = page.getByRole("listitem").filter({ hasText: venue });
  await expect(row).toContainText("Bản nháp");
  const edit = await row.getByRole("link", { name: "Sửa trận ngày 23/04/2027" }).getAttribute("href");
  if (!edit) throw new Error("Expected an edit route for the saved match.");
  const matchId = edit.split("/")[3];
  const draft = await testClient().from("matches").select("id").eq("id", matchId).maybeSingle();
  expect(draft.error).toBeNull();
  expect(draft.data).toBeNull();
  expect(await readMatchStatistics()).toEqual(baseline);

  const secondEditor = await context.newPage();
  await Promise.all([page.goto(edit), secondEditor.goto(edit)]);
  await page.getByRole("button", { name: "Chọn CAP – Minh Hải" }).click();
  await page.getByRole("button", { name: "Chọn CAP – Mạnh Messi" }).click();
  await Promise.all([page, secondEditor].map((editor) => editor.getByRole("button", { name: "Tiếp tục nhập kết quả" }).click()));
  await expect(page.getByLabel("Ghi chú nội bộ")).toHaveValue("Chỉ quản trị viên xem được");
  await expect(secondEditor.getByLabel("Trạng thái")).toHaveValue("draft");

  await page.getByLabel("Trạng thái").selectOption("published");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu kết quả và cập nhật thống kê.");
  await expect(row).toContainText("Đã công bố");
  expect(await readMatchStatistics()).toEqual({ appearances: baseline.appearances + 1, goals: baseline.goals + 1 });
  await page.goto("/matches?year=2027&month=04");
  await expect(page.getByRole("region", { name: "Kết quả gần nhất" }).getByRole("link", { name: /Chi tiết trận đấu/u })).toHaveCount(1);
  await expect(page.locator(".match-score-compact")).toHaveCount(0);

  await secondEditor.getByLabel("Sân thi đấu").fill("Bản sửa cũ");
  await secondEditor.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(secondEditor.locator("#admin-content").getByRole("alert")).toHaveText("Trận đấu đã được thay đổi. Tải lại trang trước khi tiếp tục.");
  await secondEditor.close();

  await page.goto(edit);
  await expect(page.getByRole("button", { name: "Bỏ CAP – Minh Hải" })).toBeVisible();
  await page.getByRole("button", { name: "Tiếp tục nhập kết quả" }).click();
  await expect(page.getByLabel("Sân thi đấu")).toHaveValue(venue);
  await extraStats.click();
  await expect(page.getByLabel("Thủng lưới của Minh Hải", { exact: true })).toHaveValue("0");
  await expect(page.getByLabel("Phút thi đấu của Minh Hải", { exact: true })).toHaveValue("45");
  await page.getByLabel("Bàn thắng của Minh Hải", { exact: true }).fill("2");
  await page.getByLabel("Tỷ số đội đỏ", { exact: true }).fill("2");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu kết quả và cập nhật thống kê.");
  expect(await readMatchStatistics()).toEqual({ appearances: baseline.appearances + 1, goals: baseline.goals + 2 });

  await row.getByRole("button", { name: "Xóa trận ngày 23/04/2027" }).click();
  const confirm = page.getByRole("dialog", { name: "Xóa trận đấu?" });
  await expect(confirm).toBeVisible();
  await confirm.getByRole("button", { name: "Hủy", exact: true }).click();
  await expect(confirm).toHaveCount(0);
  await row.getByRole("button", { name: "Xóa trận ngày 23/04/2027" }).click();
  await confirm.getByRole("button", { name: "Xóa trận đấu", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Đã xóa trận đấu và cập nhật thống kê.");
  await expect(row).toHaveCount(0);
  expect(await readMatchStatistics()).toEqual(baseline);

  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page.getByRole("heading", { name: "Quản trị Block F" })).toBeVisible();
});
