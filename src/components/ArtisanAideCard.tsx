import Link from 'next/link';
import type { ScoredAide } from '@/lib/artisans';
import { normalizeRegion, normalizeSector } from '@/lib/taxonomy';

function cleanText(value?: string | null): string {
  return value ? value.replace(/\s+/g, ' ').trim() : '';
}

function formatDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function statusLabel(statut?: string | null): string {
  if (statut === 'ouverte') return 'Ouverte';
  if (statut === 'a_venir') return 'À venir';
  return 'Statut à vérifier';
}

export default function ArtisanAideCard({ item }: { item: ScoredAide }) {
  const { aide } = item;
  const deadline = formatDate(aide.date_limite);
  const opening = formatDate(aide.date_ouverture);
  const verified = formatDate(aide.date_verification);
  const amount = cleanText(aide.montant_resume);
  const description = cleanText(aide.meta_description);

  return (
    <article className="ra-card flex h-full flex-col justify-between rounded-2xl border-t-4 border-t-blue-600 p-6 transition hover:-translate-y-0.5 hover:border-blue-300">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex max-w-[170px] truncate rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
            {normalizeRegion(aide.region)}
          </span>
          <span className="inline-flex max-w-[190px] truncate rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
            {normalizeSector(aide.secteur)}
          </span>
          <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            {statusLabel(aide.statut)}
          </span>
        </div>

        <h3 className="ra-display mb-2.5 text-xl font-bold leading-snug text-slate-900">
          <Link href={`/aide/${aide.slug}`} className="hover:text-blue-700">
            {cleanText(aide.titre_seo)}
          </Link>
        </h3>

        {description && (
          <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {description}
          </p>
        )}

        {amount && (
          <div className="mb-4 rounded-xl border border-emerald-200/70 bg-emerald-50/80 px-3 py-2.5">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
              Montant &amp; prise en charge
            </p>
            <p className="line-clamp-3 text-xs font-medium leading-relaxed text-emerald-950">
              {amount}
            </p>
          </div>
        )}

        <dl className="space-y-1.5 text-xs leading-relaxed text-slate-600">
          {deadline ? (
            <div>
              <dt className="inline font-semibold text-slate-800">Date limite connue : </dt>
              <dd className="inline">{deadline}</dd>
            </div>
          ) : (
            <div>
              <dt className="inline font-semibold text-slate-800">Date limite : </dt>
              <dd className="inline">non publiée dans la fiche, à vérifier</dd>
            </div>
          )}
          {opening && (
            <div>
              <dt className="inline font-semibold text-slate-800">Ouverture : </dt>
              <dd className="inline">{opening}</dd>
            </div>
          )}
          {verified && (
            <div>
              <dt className="inline font-semibold text-slate-800">Fiche vérifiée le : </dt>
              <dd className="inline">{verified}</dd>
            </div>
          )}
          {cleanText(aide.financeurs) && (
            <div>
              <dt className="inline font-semibold text-slate-800">Financeur : </dt>
              <dd className="inline">{cleanText(aide.financeurs)}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs font-semibold">
        <a
          href={aide.lien_officiel}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="text-blue-700 hover:underline"
        >
          Site officiel gratuit ↗
        </a>
        <Link href={`/aide/${aide.slug}`} className="text-slate-700 hover:text-blue-700">
          Voir la fiche →
        </Link>
      </div>
    </article>
  );
}
