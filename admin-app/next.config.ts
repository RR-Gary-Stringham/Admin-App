import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, ".."),
  outputFileTracingIncludes: {
    "/component-library": ["../docs/APP-THEME-TOKEN-MAP.md"],
  },
  allowedDevOrigins: ["**.run.app", "127.0.0.1"],
  experimental: {
    externalDir: true,
    reactDebugChannel: false,
  },
  turbopack: {
    root: path.join(__dirname, ".."),
  },
};

export default nextConfig;
