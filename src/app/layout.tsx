import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "@/components/providers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BigDotAfrica Podcast",
  description: "Discover inspiring stories, insights, and conversations from across Africa. Join BigDotAfrica for engaging podcast episodes covering technology, business, culture, and innovation.",
  keywords: "BigDotAfrica, Africa podcast, technology, business, innovation, culture, African stories",
  authors: [{ name: "BigDotAfrica" }],
  creator: "BigDotAfrica",
  publisher: "BigDotAfrica",
  openGraph: {
    title: "BigDotAfrica Podcast",
    description: "Discover inspiring stories, insights, and conversations from across Africa",
    url: "https://bigdotafrica.com",
    siteName: "BigDotAfrica Podcast",
    images: [
      {
        url: "/logo.jpg",
        width: 1200,
        height: 630,
        alt: "BigDotAfrica Logo",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BigDotAfrica Podcast",
    description: "Discover inspiring stories, insights, and conversations from across Africa",
    images: ["/logo.jpg"],
    creator: "@bigdotafrica",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/logo.jpg" type="image/jpeg" />
        <link rel="apple-touch-icon" href="/logo.jpg" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col`}
      >
        <Providers>
          <Header />
          <main className="flex-1">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
