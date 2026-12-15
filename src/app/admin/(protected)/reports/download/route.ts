import type { NextRequest } from "next/server";
import { getAdminAccess } from "@/features/auth/access";
import { getReportData } from "@/features/reports/data";
import { buildReportWorkbook } from "@/features/reports/workbook";
import { getPeriod } from "@/lib/period";

export const runtime = "nodejs";

const noCache = { "Cache-Control": "private, no-store" };

export async function GET(request: NextRequest) {
  const access = await getAdminAccess();

  if (access.status === "unauthenticated") return new Response("Đăng nhập để tải báo cáo.", { status: 401, headers: noCache });
  if (access.status === "forbidden") return new Response("Tài khoản chưa có quyền quản trị.", { status: 403, headers: noCache });
  if (access.status === "unavailable") return new Response("Tạm thời không thể kiểm tra quyền quản trị.", { status: 503, headers: noCache });

  try {
    const { searchParams } = request.nextUrl;
    const period = await getPeriod(access.client, {
      year: searchParams.get("year") ?? undefined,
      month: searchParams.get("month") ?? undefined,
    });
    const workbook = await buildReportWorkbook(await getReportData(access.client, period), period);
    const month = period.month ? `-${String(period.month).padStart(2, "0")}` : "";

    return new Response(workbook, {
      headers: {
        ...noCache,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="Block_F_${period.year}${month}.xlsx"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Tạm thời không thể xuất báo cáo. Vui lòng thử lại.", { status: 503, headers: noCache });
  }
}
