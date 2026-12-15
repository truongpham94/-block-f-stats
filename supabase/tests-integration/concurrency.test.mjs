import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createClient } from "@supabase/supabase-js";

function localClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  assert.equal(url, "http://127.0.0.1:54321", "requires the disposable local Supabase project");
  assert.ok(key, "requires the local publishable key");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

test("public account registration is disabled", async () => {
  const signup = await localClient().auth.signUp({
    email: `fixture-${randomUUID()}@example.com`,
    password: "BlockF-fixture-2027!",
  });
  assert.equal(signup.error?.code, "signup_disabled", signup.error?.message);
});

test("concurrent match creates are idempotent and concurrent edits allow one winner", async () => {
  const client = localClient();
  const signIn = await client.auth.signInWithPassword({
    email: "admin@blockf.test",
    password: "BlockF-local-2027!",
  });
  assert.equal(signIn.error, null, signIn.error?.message);

  const id = randomUUID();
  const payload = {
    id,
    played_on: "2027-03-24",
    status: "draft",
    teams: ["red", "blue"].map((color) => ({
      color,
      score: 0,
      own_goals_received: 0,
      captain_id: null,
      players: [],
    })),
  };

  try {
    const creates = await Promise.all([
      client.rpc("save_match", { payload }),
      client.rpc("save_match", { payload }),
    ]);
    for (const result of creates) {
      assert.equal(result.error, null, result.error?.message);
      assert.equal(result.data, id);
    }

    const beforeEdits = await client.from("matches").select("version").eq("id", id).single();
    assert.equal(beforeEdits.error, null, beforeEdits.error?.message);
    assert.equal(beforeEdits.data.version, 1);

    const venues = ["Concurrent edit A", "Concurrent edit B"];
    const edits = await Promise.all(venues.map((venue) => client.rpc("save_match", {
      payload: { ...payload, venue },
      expected_version: 1,
    })));
    const winner = edits.findIndex(({ error }) => error === null);
    assert.ok(winner >= 0, "one edit should succeed");
    assert.equal(edits[winner].data, id);
    assert.equal(edits[1 - winner].error?.message, "stale_match");

    const final = await client.from("matches").select("venue,version").eq("id", id).single();
    assert.equal(final.error, null, final.error?.message);
    assert.deepEqual(final.data, { venue: venues[winner], version: 2 });
  } finally {
    const saved = await client.from("matches").select("version").eq("id", id).maybeSingle();
    assert.equal(saved.error, null, saved.error?.message);
    if (saved.data) {
      const cleanup = await client.rpc("delete_match", { match_id: id, expected_version: saved.data.version });
      assert.equal(cleanup.error, null, cleanup.error?.message);
    }
  }
});
