import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const nextConfig: NextConfig = {
  // SAMMY se sirve como app instalable; las imágenes de marca son pocas y
  // ya están optimizadas al construir el set de íconos (ver scripts de M1).
  images: {
    formats: ["image/webp"],
  },
};

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development",
});

export default withSerwist(nextConfig);
