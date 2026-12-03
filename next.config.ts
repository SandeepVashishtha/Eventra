import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-lib", "qrcode", "nodemailer"],
};

export default nextConfig;
