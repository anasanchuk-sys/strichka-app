import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = new URL(`${protocol}://${host}`);

  return {
    metadataBase: base,
    title: "Стрічка — менше шуму, більше вашого",
    description: "Кінцева добірка матеріалів із ваших соціальних мереж за темами й часом, які ви обрали самі.",
    applicationName: "Стрічка",
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "Стрічка",
    },
    openGraph: {
      type: "website",
      locale: "uk_UA",
      siteName: "Стрічка",
      title: "Менше шуму. Більше вашого.",
      description: "Без реклами, нескінченного скролу й випадкових тем.",
      images: [{
        url: new URL("/og.png", base).toString(),
        width: 1200,
        height: 630,
        alt: "Стрічка — спокійна персональна добірка матеріалів",
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Стрічка — менше шуму, більше вашого",
      description: "Кінцева добірка матеріалів за вашими правилами.",
      images: [new URL("/og.png", base).toString()],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f5f2ea",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="uk">
      <body>{children}</body>
    </html>
  );
}
