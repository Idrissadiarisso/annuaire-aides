import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.radaraides.fr"),
  title: {
    default: "Radar Aides — Subventions, prêts & financements publics",
    template: "%s | Radar Aides",
  },
  description:
    "Découvrez et filtrez les aides publiques, subventions, prêts et dispositifs de financement disponibles en France par région et secteur d'activité.",
  alternates: {
    canonical: "./",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "https://www.radaraides.fr",
    siteName: "Radar Aides",
    title: "Radar Aides — Subventions, prêts & financements publics",
    description:
      "Trouvez rapidement les aides publiques et subventions adaptées à votre projet par territoire et secteur d'activité.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Radar Aides — Subventions, prêts & financements publics",
    description:
      "Trouvez rapidement les aides publiques et subventions adaptées à votre projet par territoire et secteur d'activité.",
  },
  verification: {
    google: "8zFCq6jCrfXvSxfT4mTFiQ_rUL7jruUFJY7kzI0OQP8",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Analytics />
      </body>
    </html>
  );
}