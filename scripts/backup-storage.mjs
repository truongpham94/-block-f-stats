import { mkdir, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";

const api = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const output = resolve(process.argv[2] ?? "backup/avatar-objects");

if (!api || !key || new URL(api).protocol !== "https:") {
  throw new Error("A production Supabase URL and protected storage credential are required.");
}

async function list(prefix, offset) {
  const response = await fetch(`${api}/storage/v1/object/list/avatars`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, apikey: key, "content-type": "application/json" },
    body: JSON.stringify({ prefix, limit: 100, offset, sortBy: { column: "name", order: "asc" } }),
  });
  if (!response.ok) throw new Error(`Storage listing failed with HTTP ${response.status}.`);
  return response.json();
}

async function download(path) {
  const objectPath = path.split("/").map(encodeURIComponent).join("/");
  const response = await fetch(`${api}/storage/v1/object/authenticated/avatars/${objectPath}`, {
    headers: { authorization: `Bearer ${key}`, apikey: key },
  });
  if (!response.ok) throw new Error(`Avatar download failed with HTTP ${response.status}.`);
  const destination = resolve(output, path);
  if (!destination.startsWith(output + sep)) throw new Error("Storage returned an unsafe object path.");
  await mkdir(resolve(destination, ".."), { recursive: true });
  await writeFile(destination, new Uint8Array(await response.arrayBuffer()), { flag: "wx" });
}

async function walk(prefix = "") {
  for (let offset = 0; ; offset += 100) {
    const entries = await list(prefix, offset);
    for (const entry of entries) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) await walk(path);
      else await download(path);
    }
    if (entries.length < 100) break;
  }
}

await mkdir(output, { recursive: true });
await walk();
console.log("Downloaded avatar objects for encrypted backup.");

