import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(process.cwd(), ".."),
  serverExternalPackages: ["ssh2", "sharp"],
  webpack(config, { isServer }) {
    if (isServer) {
      config.externals.push(
        ({ request }: { request?: string }, callback: (error?: Error | null, result?: string) => void) => {
          if (request === "sharp" || request === "ssh2") {
            callback(null, `commonjs ${request}`);
          } else {
            callback();
          }
        },
      );
    }
    return config;
  },
};

export default nextConfig;
