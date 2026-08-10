import type { MetadataRoute } from "next";

/**
 * Manifest PWA de SAMMY.
 * El ícono usa el arte final del logo (dinosaurio + palabra SAMMY),
 * ver docs/DESIGN_SYSTEM.md y sección 71 del master doc.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SAMMY — Cada momento cuenta.",
    short_name: "SAMMY",
    description:
      "Copiloto de crianza y seguimiento infantil: rutina, sueño, alimentación, salud y acompañamiento para tu bebé.",
    start_url: "/today",
    id: "/today",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fffbf3",
    theme_color: "#34b6b0",
    categories: ["health", "lifestyle", "parenting"],
    lang: "es-CO",
    icons: [
      { src: "/icons/icon-72.png", sizes: "72x72", type: "image/png" },
      { src: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
      { src: "/icons/icon-128.png", sizes: "128x128", type: "image/png" },
      { src: "/icons/icon-144.png", sizes: "144x144", type: "image/png" },
      { src: "/icons/icon-152.png", sizes: "152x152", type: "image/png" },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      { src: "/icons/icon-256.png", sizes: "256x256", type: "image/png" },
      { src: "/icons/icon-384.png", sizes: "384x384", type: "image/png" },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
