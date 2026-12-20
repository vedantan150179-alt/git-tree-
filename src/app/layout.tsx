import type { Metadata, Viewport } from "next";
import "./globals.css";

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,500;0,600;1,400;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000",
  ),
  title: {
    default: "Gift Tree — Time-locked holiday wishes",
    template: "%s · Gift Tree",
  },
  description:
    "Create a personalized 3D Gift Tree, share your link, and let friends leave wrapped notes that stay sealed on the server until your unlock date.",
  openGraph: {
    title: "Gift Tree — Time-locked holiday wishes",
    description:
      "Friends wrap virtual gifts with secret notes inside. Boxes stay sealed until the unlock date you choose. Built by Velvet_heart 🌼",
    type: "website",
  },
  creator: "Velvet_heart",
  authors: [{ name: "Velvet_heart" }],
};

export const viewport: Viewport = {
  themeColor: "#121a2d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
