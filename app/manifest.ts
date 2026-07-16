import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Стрічка",
    short_name: "Стрічка",
    description: "Кінцева добірка матеріалів за вашими темами й межами уваги.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f2ea",
    theme_color: "#23634d",
    lang: "uk",
    categories: ["lifestyle", "productivity", "education"],
  };
}
