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
const manhMessi = "20000000-0000-4000-8000-000000000002";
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
  await page.getByLabel("Cầu thủ vãng lai").check();
  await page.getByLabel("Ảnh đại diện").setInputFiles(avatar);
  await page.getByRole("button", { name: "Lưu cầu thủ" }).click();
  await expect(page.locator("#admin-content").getByRole("status")).toHaveText("Đã lưu cầu thủ.");

  const newRow = page.getByRole("listitem").filter({ hasText: name });
  await expect(newRow).toContainText("Vãng lai");
  await expect(newRow).toContainText("#37 · Hậu vệ");
  const guestRecord = await testClient().from("players").select("is_guest").eq("name", name).single();
  expect(guestRecord.data?.is_guest).toBe(true);
  const uploadedImage = newRow.locator("img");
  await expect.poll(() => uploadedImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1);
  const oldAvatar = await uploadedImage.getAttribute("src");
  if (!oldAvatar) throw new Error("Expected an avatar public URL.");
  expect((await page.request.get(oldAvatar)).ok()).toBe(true);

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

  await page.goto("/admin/reports?year=2027&month=02");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("link", { name: "Tải Excel (.xlsx)" }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("Block_F_2027-02.xlsx");
  const path = await download.path();
  if (!path) throw new Error("Expected a workbook download.");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(path);
  expect(workbook.worksheets.map(({ name }) => name)).toEqual(["Cầu thủ", "Đội trưởng", "Trận đấu", "Tham gia"]);

  const players = workbook.getWorksheet("Cầu thủ");
  const exportedGuest = players
    ? players.getRows(2, Math.max(0, players.rowCount - 1)).find((row) => row.getCell(1).value === editedName)
    : undefined;
  expect(exportedGuest?.getCell(2).value).toBe("Vãng lai");
  const formulaLikeRowIndex = (players?.getColumn(1).values ?? []).findIndex((value) => value === editedName);
  const formulaLikeRow = formulaLikeRowIndex > 0 ? players?.getRow(formulaLikeRowIndex) : undefined;
  expect(formulaLikeRow?.getCell(1).value).toBe(editedName);
  expect(formulaLikeRow?.getCell(1).type).toBe(ExcelJS.ValueType.String);
});

test("administrator validates, drafts, publishes, edits and deletes a match with optimistic concurrency", async ({ context, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await expect(page.getByRole("heading", { name: "Bảng điều khiển" })).toBeVisible();
  await page.getByRole("link", { name: "Nhập kết quả" }).click();

  const venue = `Sân kiểm thử ${randomUUID().slice(0, 8)}`;
  const baseline = await readMatchStatistics();
  await page.getByLabel("Ngày thi đấu").fill(fixtureDate);
  await page.getByLabel("Sân thi đấu").fill(venue);
  await page.getByLabel("Ghi chú nội bộ").fill("Chỉ quản trị viên xem được");
  await page.getByLabel("Minh Hải", { exact: true }).selectOption("red");
  await page.getByLabel("Mạnh Messi", { exact: true }).selectOption("blue");
  await page.getByLabel("Trạng thái").selectOption("published");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Chọn đội trưởng thuộc đội đỏ." })).toBeVisible();

  await page.getByLabel("Trạng thái").selectOption("draft");
  await page.getByLabel("Bàn của Minh Hải", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Tỷ số đội đỏ phải bằng" })).toBeVisible();

  await page.getByLabel("Tỷ số đội đỏ", { exact: true }).fill("1");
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
  await expect(page.getByLabel("Ghi chú nội bộ")).toHaveValue("Chỉ quản trị viên xem được");
  await expect(secondEditor.getByLabel("Trạng thái")).toHaveValue("draft");

  await page.getByLabel("Trạng thái").selectOption("published");
  await page.getByLabel("CAP đội đỏ").selectOption(minhHai);
  await page.getByLabel("CAP đội xanh").selectOption(manhMessi);
  await page.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu kết quả và cập nhật thống kê.");
  await expect(row).toContainText("Đã công bố");
  expect(await readMatchStatistics()).toEqual({ appearances: baseline.appearances + 1, goals: baseline.goals + 1 });

  await secondEditor.getByLabel("Sân thi đấu").fill("Bản sửa cũ");
  await secondEditor.getByRole("button", { name: "Lưu kết quả" }).click();
  await expect(secondEditor.locator("#admin-content").getByRole("alert")).toHaveText("Trận đấu đã được thay đổi. Tải lại trang trước khi tiếp tục.");
  await secondEditor.close();

  await page.goto(edit);
  await expect(page.getByLabel("Sân thi đấu")).toHaveValue(venue);
  await page.getByLabel("Bàn của Minh Hải", { exact: true }).fill("2");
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
