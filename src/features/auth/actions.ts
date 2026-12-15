"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getAdminAccess } from "./access";

const credentialsSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  password: z.string().min(1).max(1024),
});

export async function signIn(_previous: string, formData: FormData) {
  const values = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!values.success) return "Nhập email hợp lệ và mật khẩu.";

  const client = await createClient();
  const { error } = await client.auth.signInWithPassword(values.data);
  if (error) {
    if (error.status === 429) return "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.";
    if (error.status === 0 || (error.status ?? 0) >= 500) return "Tạm thời không thể đăng nhập. Vui lòng thử lại.";
    return "Email hoặc mật khẩu không đúng.";
  }

  const access = await getAdminAccess(client);
  if (access.status === "authorized") redirect("/admin");

  await client.auth.signOut({ scope: "local" });
  return access.status === "unavailable"
    ? "Tạm thời không thể kiểm tra quyền quản trị. Vui lòng thử lại."
    : "Tài khoản này chưa có quyền quản trị Block F.";
}

export async function signOut() {
  const client = await createClient();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) redirect("/admin/login?reason=signout");
  redirect("/admin/login");
}
