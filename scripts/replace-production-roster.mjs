import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { createClient } from "@supabase/supabase-js";

const projectRef = "hkyxytxnpvnzsjrbcqqj";
const projectUrl = `https://${projectRef}.supabase.co`;
const extraDemoDraftId = "f92ecdef-ec86-476a-8565-46fe77b7f535";
const archivePath = "docs/HINH ANH BLOCK F.zip";
const rosterPath = "docs/ds doi bong.xlsx";
const imageBySlug = new Map([
  ["cong-onana", "cong ona.jpg"],
  ["cuong-deo", "cuong deo.jpg"],
  ["hai-dau-bac", "HAI.jpg"],
  ["hiep-ga", "HIEP.JPG"],
  ["hieu-hino", "hieu.JPG"],
  ["hung-dai-loc", "HUNG.JPG"],
  ["huy-bia", "huy bia.png"],
  ["khanh-pisaka", "khanh.JPG"],
  ["khoa-bao", "KHOA.JPG"],
  ["le-quy", "LE QUY.JPG"],
  ["long-lac", "LONG.JPG"],
  ["manh-messi", "MANH.JPG"],
  ["phuong-xe-ui", "PHUONG VIET.JPG"],
  ["son-nui", "son nui.jpg"],
  ["son-hongmin", "SON.JPG"],
  ["jap-tam", "TAM.JPG"],
  ["thang-man", "THANG MAN.jpg"],
  ["huu-thang", "thang.jpg"],
  ["thanh-toc-do", "THANH.JPG"],
  ["thuong-nhim", "THUONG NHIM.jpg"],
  ["ngoc-tin-ramos", "TIN.JPG"],
  ["nam-truong", "TRUONG.JPG"],
  ["tuan-anh-gk", "tuan anh.jpg"],
  ["tung-vlit", "tung vl.JPG"],
  ["tuong-kinh", "TUONG KINH.JPG"],
]);
const positionMap = new Map([
  ["THỦ MÔN", "goalkeeper"],
  ["HẬU VỆ CÁNH", "defender"],
  ["TRUNG VỆ", "defender"],
  ["TIỀN VỆ", "midfielder"],
  ["TIỀN ĐẠO", "forward"],
]);

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function readRoster() {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(rosterPath);
  const rows = workbook.worksheets[0].getSheetValues().slice(2).filter(Boolean);
  const seenSlugs = new Set();
  const players = rows.map((row, index) => {
    const name = String(row[2] ?? "").trim();
    const sourcePosition = String(row[3] ?? "").trim();
    const slug = slugify(name);
    const jerseyNumber = row[6] == null || row[6] === "" ? null : Number(row[6]);
    const position = positionMap.get(sourcePosition);
    const imageFile = imageBySlug.get(slug);
    if (!name || !position || !imageFile || seenSlugs.has(slug)) {
      throw new Error(`Roster row ${index + 2} is missing a valid name, position, unique slug, or photo mapping.`);
    }
    if (row[4] !== 0 || row[5] !== 0) throw new Error(`Expected zero starting goals and assists for ${name}.`);
    if (jerseyNumber !== null && (!Number.isInteger(jerseyNumber) || jerseyNumber < 0)) {
      throw new Error(`Invalid jersey number for ${name}.`);
    }
    seenSlugs.add(slug);
    const id = `b0000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
    return {
      id,
      slug,
      name,
      jersey_number: jerseyNumber,
      position,
      avatar_path: `${id}/${id}.jpg`,
      imageFile,
    };
  });
  if (players.length !== 25 || imageBySlug.size !== 25) throw new Error("Expected 25 real players and 25 mapped photos.");
  return players;
}

const players = await readRoster();
if (!process.argv.includes("--apply")) {
  console.log("Roster validated: 25 players, 25 matched source photos, zero goals/assists, no database changes.");
  console.log("Use --apply with BLOCKF_DEMO_CONFIRM_PROJECT set to the exact project ref to replace production demo data.");
  process.exit(0);
}

if (requireEnv("BLOCKF_DEMO_SUPABASE_URL").replace(/\/$/, "") !== projectUrl) {
  throw new Error("Refusing to write: the Supabase URL is not the approved production project.");
}
if (requireEnv("BLOCKF_DEMO_CONFIRM_PROJECT") !== projectRef) {
  throw new Error("Refusing to write: set BLOCKF_DEMO_CONFIRM_PROJECT to the exact production ref.");
}

const supabase = createClient(projectUrl, requireEnv("BLOCKF_DEMO_PUBLISHABLE_KEY"), {
  auth: { autoRefreshToken: false, persistSession: false },
});
const { data: session, error: authError } = await supabase.auth.signInWithPassword({
  email: requireEnv("BLOCKF_DEMO_ADMIN_EMAIL"),
  password: requireEnv("BLOCKF_DEMO_ADMIN_PASSWORD"),
});
if (authError || !session.user) throw new Error(`Admin sign-in failed: ${authError?.message ?? "no user returned"}`);
const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
if (adminError || isAdmin !== true) throw new Error("The signed-in user is not an authorized Block F admin.");

const { data: currentPlayers, error: playerReadError } = await supabase
  .from("players").select("id,avatar_path").order("id");
const { data: currentMatches, error: matchReadError } = await supabase
  .from("matches").select("id,played_on,status,venue,version").order("id");
if (playerReadError || matchReadError) throw playerReadError ?? matchReadError;
const expectedPlayerIds = new Set(Array.from({ length: 30 }, (_, i) => `d0000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`));
const expectedMatchIds = new Set(Array.from({ length: 52 }, (_, i) => `d1000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`));
const extraDraft = currentMatches.find(({ id }) => id === extraDemoDraftId);
if (currentPlayers.length !== 30 || currentMatches.length !== 52 + Number(Boolean(extraDraft))
  || currentPlayers.some(({ id }) => !expectedPlayerIds.has(id))
  || currentMatches.some(({ id }) => id !== extraDemoDraftId && !expectedMatchIds.has(id))) {
  throw new Error("Refusing replacement: production does not match the verified demo dataset and known extra draft.");
}
const oldAvatarPaths = currentPlayers.map(({ avatar_path }) => avatar_path).filter(Boolean);
if (extraDraft) {
  if (extraDraft.played_on !== "2026-12-16" || extraDraft.status !== "draft"
    || extraDraft.venue !== "Gia Phú Stadium" || extraDraft.version !== 1) {
    throw new Error("Refusing to remove the extra match: its known draft metadata has changed.");
  }
  const { data: draftPlayers, error: draftPlayersError } = await supabase
    .from("match_players").select("player_id").eq("match_id", extraDemoDraftId);
  const { data: draftTeams, error: draftTeamsError } = await supabase
    .from("match_teams").select("score").eq("match_id", extraDemoDraftId);
  if (draftPlayersError || draftTeamsError) throw draftPlayersError ?? draftTeamsError;
  if (draftPlayers.length !== 13 || draftTeams.length !== 2
    || draftTeams.map(({ score }) => score).sort((a, b) => a - b).join(",") !== "3,5"
    || draftPlayers.some(({ player_id }) => !expectedPlayerIds.has(player_id))) {
    throw new Error("Refusing to remove the extra match: its known demo lineup or score has changed.");
  }
}

const tempDir = await mkdtemp(join(tmpdir(), "blockf-real-roster-"));
const uploadedPaths = [];
try {
  for (const player of players) {
    const bytes = execFileSync("unzip", ["-p", archivePath, `HINH ANH BLOCK F/${player.imageFile}`], { maxBuffer: 64 * 1024 * 1024 });
    if (!bytes.length) throw new Error(`Missing source image for ${player.name}.`);
    const inputPath = join(tempDir, `${player.id}-source`);
    const outputPath = join(tempDir, `${player.id}.jpg`);
    await writeFile(inputPath, bytes);
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "82", "-Z", "1000", inputPath, "--out", outputPath], { stdio: "ignore" });
    const image = await readFile(outputPath);
    if (image.length > 2 * 1024 * 1024) throw new Error(`Compressed avatar exceeds the storage limit for ${player.name}.`);
    const { error: uploadError } = await supabase.storage.from("avatars").upload(player.avatar_path, image, {
      contentType: "image/jpeg",
      cacheControl: "31536000",
      upsert: false,
    });
    if (uploadError) throw new Error(`Could not upload ${player.name}'s image: ${uploadError.message}`);
    uploadedPaths.push(player.avatar_path);
  }

  if (extraDraft) {
    const { data: deleted, error: deleteError } = await supabase.rpc("delete_match", {
      match_id: extraDraft.id,
      expected_version: extraDraft.version,
    });
    if (deleteError || deleted !== true) {
      throw new Error(`Could not remove the verified extra demo draft: ${deleteError?.message ?? "delete was not confirmed"}`);
    }
  }

  const rosterPayload = players.map((player) => ({
    id: player.id,
    slug: player.slug,
    name: player.name,
    jersey_number: player.jersey_number,
    position: player.position,
    avatar_path: player.avatar_path,
  }));
  const { data: replaced, error: replaceError } = await supabase.rpc("replace_demo_dataset_with_roster", { roster: rosterPayload });
  if (replaceError) throw new Error(`Production replacement failed: ${replaceError.message}`);
  if (replaced?.[0]?.deleted_matches !== 52 || replaced?.[0]?.deleted_players !== 30 || replaced?.[0]?.inserted_players !== 25) {
    throw new Error("Replacement returned unexpected counts; inspect production before retrying.");
  }

  if (oldAvatarPaths.length) {
    const { error: removeError } = await supabase.storage.from("avatars").remove(oldAvatarPaths);
    if (removeError) throw new Error(`Roster replaced, but old demo avatars could not be removed: ${removeError.message}`);
  }

  const { data: finalPlayers, error: finalPlayersError } = await supabase
    .from("players").select("id,slug,name,jersey_number,position,avatar_path").order("slug");
  const { count: finalMatchCount, error: finalMatchError } = await supabase
    .from("matches").select("id", { count: "exact", head: true });
  const { data: adminCheck, error: adminCheckError } = await supabase.rpc("is_admin");
  if (finalPlayersError || finalMatchError || adminCheckError) {
    throw finalPlayersError ?? finalMatchError ?? adminCheckError;
  }
  if (finalPlayers.length !== 25 || finalMatchCount !== 0 || adminCheck !== true
    || finalPlayers.some((player) => !players.some((expected) => expected.id === player.id && expected.avatar_path === player.avatar_path))) {
    throw new Error("Final production verification failed.");
  }

  console.log("Production replacement verified: 25 real players, 0 matches, 25 real photos; admin sign-in still has admin access.");
  await supabase.auth.signOut();
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
