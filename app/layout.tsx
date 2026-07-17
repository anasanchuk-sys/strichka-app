import type { Metadata, Viewport } from "next";
import "./globals.css";

const isGitHubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGitHubPages ? "/strichka-app" : "";
const publicUrl = "https://anasanchuk-sys.github.io/strichka-app/";

export const metadata: Metadata = {
  metadataBase: new URL(publicUrl),
  title: "Стрічка — менше шуму, більше вашого",
  description: "Одна спокійна стрічка з прихованими до відкриття матеріалами YouTube, Pinterest і Telegram.",
  applicationName: "Стрічка",
  manifest: `${basePath}/manifest.webmanifest`,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Стрічка",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: `${basePath}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { url: `${basePath}/icon-512.png`, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: `${basePath}/apple-touch-icon.png`, sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    url: publicUrl,
    locale: "uk_UA",
    siteName: "Стрічка",
    title: "Менше шуму. Більше вашого.",
    description: "Одна вертикальна добірка YouTube, Pinterest і Telegram, де кожен матеріал прихований до вашого натискання.",
    images: [{
      url: `${publicUrl}og.png`,
      width: 1200,
      height: 630,
      alt: "Стрічка — спокійна персональна добірка матеріалів",
    }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Стрічка — менше шуму, більше вашого",
    description: "Кінцева вертикальна добірка з прихованими матеріалами YouTube, Pinterest і Telegram.",
    images: [`${publicUrl}og.png`],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
