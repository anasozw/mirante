import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Em dev, o Next bloqueia o acesso aos recursos de desenvolvimento (HMR, scripts)
  // vindos de outra origem. Sem isto, abrir pelo IP da rede (ex.: no celular,
  // http://192.168.x.x:3000) mostra a página, mas nenhum botão funciona.
  allowedDevOrigins: ["192.168.*.*"],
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
