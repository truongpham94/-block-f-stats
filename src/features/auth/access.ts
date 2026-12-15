import "server-only";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getAdminAccess(existingClient?: Awaited<ReturnType<typeof createClient>>) {
  const client = existingClient ?? await createClient();
  const { data, error } = await client.auth.getUser();

  if (!data.user) {
    const unavailable = error?.status === 0 || (error?.status ?? 0) >= 500;
    if (unavailable) return { status: "unavailable" } as const;
    return { status: "unauthenticated" } as const;
  }

  const { data: isAdmin, error: membershipError } = await client.rpc("is_admin");
  if (membershipError) return { status: "unavailable" } as const;
  if (!isAdmin) return { status: "forbidden" } as const;
  return { status: "authorized", client, user: data.user } as const;
}

export async function requireAdmin() {
  const access = await getAdminAccess();
  if (access.status === "authorized") return access;
  if (access.status === "unavailable") throw new Error("Admin access could not be verified");
  redirect(access.status === "forbidden" ? "/admin/login?reason=forbidden" : "/admin/login");
}
