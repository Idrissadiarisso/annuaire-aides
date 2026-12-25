import Link from 'next/link';
import type { SyntheseMaillageListe } from '@/lib/artisans';

/**
 * Liens contextuels d'une page liste (région, secteur) vers
 * /echeances et les pages métier — uniquement quand les aides de la
 * liste le prouvent (voir syntheseMaillageListe). Sans signal réel,
 * le bloc ne s'affiche pas : aucun lien hors sujet.
 */
export default function MaillageListe({
  synthese,
  contexte,
}: {
  synthese: SyntheseMaillageListe;
  /** Ex. « pour le territoire Bretagne », « dans ce secteur ». */
  contexte: string;
}) {
  const { echeancesProches, metiers } = synthese;
  if (echeancesProches === 0 && metiers.length === 0) return null;

  return (
    <section
      aria-label="Aller plus loin"
      className="ra-card mb-10 rounded-2xl p-5 text-sm leading-relaxed text-slate-700 sm:p-6"
    >
      <h2 className="mb-2 text-base font-bold text-slate-900">Aller plus loin</h2>
      <ul className="space-y-1.5">
        {echeancesProches > 0 && (
          <li>
            {echeancesProches}{' '}
            {echeancesProches > 1 ? 'aides répertoriées' : 'aide répertoriée'}{' '}
            {contexte} {echeancesProches > 1 ? 'ferment' : 'ferme'} sous 90
            jours :{' '}
            <Link
              href="/echeances"
              className="font-semibold text-blue-700 hover:underline"
            >
              voir les aides qui ferment bientôt, triées par date limite
            </Link>
            .
          </li>
        )}
        {metiers.map(({ metier, count }) => (
          <li key={metier.slug}>
            {count} aides de cette liste concernent l’activité des{' '}
            {metier.shortLabel} :{' '}
            <Link
              href={`/artisans/${metier.slug}`}
              className="font-semibold text-blue-700 hover:underline"
            >
              aides pour {metier.shortLabel}
            </Link>
            .
          </li>
        ))}
        {metiers.length > 0 && (
          <li>
            <Link
              href="/artisans"
              className="font-semibold text-blue-700 hover:underline"
            >
              Toutes les aides regroupées par métier
            </Link>
          </li>
        )}
      </ul>
    </section>
  );
}
