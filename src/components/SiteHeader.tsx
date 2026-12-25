import Link from 'next/link';

interface SiteHeaderProps {
  /** Largeur du contenu, alignée sur la page (défaut : max-w-6xl). */
  widthClassName?: string;
  /** Lien secondaire à droite (ex. retour liste). */
  action?: { href: string; label: string };
}

function RadarMark() {
  return (
    <svg
      viewBox="0 0 40 40"
      className="h-10 w-10 shrink-0"
      role="img"
      aria-label="Radar Aides"
    >
      <rect width="40" height="40" rx="10" fill="#10233f" />
      <circle cx="20" cy="20" r="12.5" fill="none" stroke="#74aa9c" strokeWidth="1.6" opacity="0.75" />
      <circle cx="20" cy="20" r="7.5" fill="none" stroke="#a9cdc2" strokeWidth="1.6" opacity="0.9" />
      <path d="M20 20 L29.5 11.5" stroke="#f0cf8a" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="20" cy="20" r="2.6" fill="#fffdf8" />
      <circle cx="27.5" cy="24.5" r="2" fill="#f0cf8a" />
    </svg>
  );
}

export default function SiteHeader({
  widthClassName = 'max-w-6xl',
  action,
}: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#ddd3bf] bg-[#fffdf8]/92 backdrop-blur-md">
      <div
        className={`mx-auto flex h-[4.25rem] items-center justify-between gap-4 px-4 sm:px-6 ${widthClassName}`}
      >
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <RadarMark />
          <span className="min-w-0 leading-tight">
            <span className="ra-display block truncate text-lg font-bold text-slate-900">
              Radar Aides
            </span>
            <span className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 sm:block">
              Financements publics
            </span>
          </span>
        </Link>

        <nav
          aria-label="Navigation principale"
          className="flex shrink-0 items-center gap-1 text-sm font-semibold sm:gap-2"
        >
          <Link
            href="/"
            className="hidden rounded-full px-3 py-2 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 md:inline-flex"
          >
            Toutes les aides
          </Link>
          <Link
            href="/artisans"
            className="rounded-full px-3 py-2 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
          >
            Artisans
          </Link>
          <Link
            href="/echeances"
            className="hidden rounded-full px-3 py-2 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 sm:inline-flex"
          >
            Échéances
          </Link>
          <Link
            href="/a-propos"
            className="hidden rounded-full px-3 py-2 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 md:inline-flex"
          >
            À propos
          </Link>
          <Link
            href="/methode"
            className="hidden rounded-full px-3 py-2 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 lg:inline-flex"
          >
            Méthode
          </Link>
          {action ? (
            <Link
              href={action.href}
              className="hidden rounded-full bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-blue-700 sm:inline-flex sm:text-sm"
            >
              {action.label}
            </Link>
          ) : (
            <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 lg:inline-flex">
              Liens officiels gratuits
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}
