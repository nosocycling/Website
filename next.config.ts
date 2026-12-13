import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev-Server vom Handy im gleichen WLAN öffnen (http://<Laptop-IP>:3000)
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
