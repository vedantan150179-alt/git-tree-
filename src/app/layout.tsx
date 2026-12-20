import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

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
    <html
      lang="en"
      className={`${fraunces.variable} ${jakarta.variable}`}
    >
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
