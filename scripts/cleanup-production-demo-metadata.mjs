import { createClient } from "@supabase/supabase-js";

const projectRef = "hkyxytxnpvnzsjrbcqqj";
const projectUrl = `https://${projectRef}.supabase.co`;

function requireEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

if (!process.argv.includes("--apply")) {
  console.log("Prepared to remove only empty 2025/2026 demo seasons and the verified extra draft's creation receipt.");
  console.log("No production reads or writes were made. Use --apply after the cleanup migration is deployed.");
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

const { data: players, error: playerError } = await supabase.from("players").select("id");
const { data: matches, error: matchError } = await supabase.from("matches").select("id");
if (playerError || matchError) throw playerError ?? matchError;
const expectedPlayerIds = new Set(Array.from({ length: 25 }, (_, i) => `b0000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`));
if (players.length !== 25 || players.some(({ id }) => !expectedPlayerIds.has(id)) || matches.length !== 0) {
  throw new Error("Refusing metadata cleanup: production must contain exactly the imported 25 players and no matches.");
}

const { data: cleanup, error: cleanupError } = await supabase.rpc("cleanup_replaced_demo_metadata");
if (cleanupError) throw new Error(`Production metadata cleanup failed: ${cleanupError.message}`);
const { data: adminAfter, error: adminAfterError } = await supabase.rpc("is_admin");
const { data: playersAfter, error: playersAfterError } = await supabase.from("players").select("id");
const { data: matchesAfter, error: matchesAfterError } = await supabase.from("matches").select("id");
for (const error of [adminAfterError, playersAfterError, matchesAfterError]) if (error) throw error;
if (adminAfter !== true || playersAfter.length !== 25 || matchesAfter.length !== 0) {
  throw new Error("Final metadata cleanup verification failed.");
}

console.log(JSON.stringify({
  deletedEmptyDemoSeasons: cleanup?.[0]?.deleted_seasons,
  deletedDemoDraftReceipts: cleanup?.[0]?.deleted_creation_receipts,
  playersRemaining: playersAfter.length,
  matchesRemaining: matchesAfter.length,
  adminStillAuthorized: adminAfter,
}));
await supabase.auth.signOut();
