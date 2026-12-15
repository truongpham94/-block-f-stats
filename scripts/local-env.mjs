import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const args = ["exec", "supabase", "status", "-o", "env"];
const output = execFileSync("pnpm", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const local = Object.fromEntries(
  output.split("\n").flatMap((line) => {
    const match = line.match(/^([A-Z_]+)="?([^"\r\n]+)"?$/);
    return match ? [[match[1], match[2]]] : [];
  }),
);
const url = local.API_URL;
const key = local.PUBLISHABLE_KEY || local.ANON_KEY;
if (!url || new URL(url).origin !== "http://127.0.0.1:54321" || !key) {
  throw new Error("Could not read the disposable local Supabase URL and publishable key.");
}
writeFileSync(".env.local", `NEXT_PUBLIC_SUPABASE_URL=${url}\nNEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${key}\n`, {
  flag: process.argv.includes("--replace") ? "w" : "wx",
  mode: 0o600,
});
console.log("Wrote the local Supabase URL and publishable key to .env.local.");
