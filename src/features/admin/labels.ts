export const positions = {
  goalkeeper: "Thủ môn",
  defender: "Hậu vệ",
  midfielder: "Tiền vệ",
  forward: "Tiền đạo",
} as const;

export const colors = { red: "đỏ", blue: "xanh" } as const;
export const statuses = { draft: "Bản nháp", published: "Đã công bố" } as const;

export function formatLocalDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export function getInitials(name: string) {
  return name.trim().split(/\s+/u).slice(-2).map((part) => part.charAt(0)).join("").toUpperCase();
}

export type ActionResult = { ok: true } | { ok: false; message: string };
export const unavailableMessage = "Tạm thời không thể lưu dữ liệu. Vui lòng thử lại.";
export const accessMessage = "Phiên đăng nhập đã hết hạn hoặc tài khoản không có quyền quản trị.";
