import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { supabaseEnvironment } from "./env";

export function createPublicClient() {
  const { url, publishableKey } = supabaseEnvironment();
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (resource, options) => fetch(resource, { ...options, cache: "no-store" }) },
  });
}
