import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Link from "next/link";
import { getQualifiedArtisanSelections } from "@/lib/artisans-server";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Thème clair uniquement (papier chaud) : empêche l'inversion automatique
// des fonds clairs par les navigateurs en mode sombre forcé, qui rendait
// le titre bleu nuit du hero illisible sur fond noir.
export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f6f1e7",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://www.radaraides.fr"),
  title: {
    default: "Radar Aides — Subventions, prêts & financements publics",
    template: "%s | Radar Aides",
  },
  description:
    "Découvrez et filtrez les aides publiques, subventions, prêts et dispositifs de financement disponibles en France par région et secteur d'activité.",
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

// Données structurées honnêtes : identité du site uniquement, aucun avis,
// aucune note, aucun témoignage, aucune coordonnée inventée.
const siteJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://www.radaraides.fr/#organization',
      name: 'Radar Aides',
      url: 'https://www.radaraides.fr',
      description:
        'Site privé d’information indépendant, non officiel, qui recense les aides publiques et renvoie gratuitement vers les organismes compétents.',
    },
    {
      '@type': 'WebSite',
      '@id': 'https://www.radaraides.fr/#website',
      name: 'Radar Aides',
      url: 'https://www.radaraides.fr',
      inLanguage: 'fr-FR',
      publisher: { '@id': 'https://www.radaraides.fr/#organization' },
    },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const qualifiedMetiers = await getQualifiedArtisanSelections();
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#f6f1e7]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
        {children}
        <footer className="border-t border-[#ddd3bf] bg-[#10233f] px-4 py-10 text-sm text-slate-200 sm:px-6">
          <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <p className="ra-display text-xl font-bold text-white">Radar Aides</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Site privé d’information, non officiel. Dépôt gratuit auprès de l’organisme.
              </p>
            </div>
            <nav aria-label="Explorer" className="space-y-2.5">
              <p className="ra-kicker text-amber-200">Explorer</p>
              <Link href="/" className="block hover:text-white hover:underline">Toutes les aides</Link>
              <Link href="/artisans" className="block hover:text-white hover:underline">Aides par métier</Link>
              <Link href="/echeances" className="block hover:text-white hover:underline">Aides qui ferment bientôt</Link>
              <Link href="/barometre" className="block hover:text-white hover:underline">Baromètre des aides</Link>
              {qualifiedMetiers.map(({ metier }) => (
                <Link key={metier.slug} href={`/artisans/${metier.slug}`} className="block hover:text-white hover:underline">
                  {metier.label}
                </Link>
              ))}
            </nav>
            <nav aria-label="Confiance et informations légales" className="space-y-2.5">
              <p className="ra-kicker text-amber-200">Confiance</p>
              <Link href="/a-propos" className="block hover:text-white hover:underline">À propos</Link>
              <Link href="/methode" className="block hover:text-white hover:underline">Méthode et sources</Link>
              <Link href="/contact" className="block hover:text-white hover:underline">Contact — signaler une erreur</Link>
              <Link href="/mentions-legales" className="block hover:text-white hover:underline">Mentions légales</Link>
              <Link href="/confidentialite" className="block hover:text-white hover:underline">Confidentialité</Link>
              <Link href="/cgv" className="block hover:text-white hover:underline">Conditions de vente</Link>
              <p className="pt-1 text-xs leading-relaxed text-slate-400">
                Aucune garantie d’éligibilité ni d’obtention.
              </p>
            </nav>
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}