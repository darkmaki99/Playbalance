import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Fait passer les fichiers CSS par Tailwind (les classes comme « bg-marque »)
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
