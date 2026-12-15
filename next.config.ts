import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["exceljs"],
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
};

export default nextConfig;
