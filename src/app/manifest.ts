import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bullio",
    short_name: "Bullio",
    description:
      "Cotações ao vivo, panorama cripto, preço-teto de ações (Bazin e Graham), comparador e notícias que movem o mercado.",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0b0b",
    theme_color: "#0b0b0b",
    icons: [
      { src: "/marca/bullio-icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/marca/bullio-icone-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
