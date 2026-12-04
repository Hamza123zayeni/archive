import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Le site s'ouvre directement sur la visite 3D du hall ; l'ancien
  // « Atelier 3D » (/musee) y mène aussi.
  async redirects() {
    return [
      { source: "/", destination: "/musee/visite", permanent: false },
      {
        source: "/:locale(fr|en|ar)",
        destination: "/:locale/musee/visite",
        permanent: false,
      },
      { source: "/musee", destination: "/musee/visite", permanent: false },
      {
        source: "/:locale(fr|en|ar)/musee",
        destination: "/:locale/musee/visite",
        permanent: false,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
