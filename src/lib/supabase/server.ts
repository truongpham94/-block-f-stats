import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database.types";
import { supabaseEnvironment } from "./env";

export async function createClient() {
  const { url, publishableKey } = supabaseEnvironment();
  const cookieStore = await cookies();
  return createServerClient<Database>(url, publishableKey, {
    global: { fetch: (resource, options) => fetch(resource, { ...options, cache: "no-store" }) },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(entries) {
        try {
          for (const { name, value, options } of entries) cookieStore.set(name, value, options);
        } catch (error) {
          if (!(error instanceof Error) || !error.message.includes("Cookies can only be modified")) throw error;
          // The proxy refreshes sessions before Server Components render.
        }
      },
    },
  });
}
