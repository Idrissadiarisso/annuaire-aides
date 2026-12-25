import type { Aide } from './supabase';

/**
 * Page /barometre : synthèse datée du catalogue, calculée depuis les
 * données réelles du catalogue partagé (colonnes listes).
 *
 * Logique pure et testable, aucun accès base, aucun chiffre inventé :
 * la page charge le catalogue une fois (getCatalogueAides, cache
 * hebdomadaire) et passe ici les aides, la date du calcul, les
 * normaliseurs secteur/région et les métiers artisans qualifiés.
 * Même patron d'injection que src/lib/echeances.ts, pour ne pas
 * instancier le client Supabase dans les tests.
 *
 * Règles de comptage, affichées telles quelles sur la page :
 * - le total compte toutes les fiches du catalogue, y compris les
 *   introuvables et clôturées, exclues des listes publiques mais
 *   comptées honnêtement dans la méthode ;
 * - les répartitions secteur/région portent sur les aides ouvertes,
 *   regroupées par libellé normalisé : un libellé unique par ligne,
 *   une aide compte une seule fois par répartition, donc chaque
 *   somme vaut exactement le nombre d'aides ouvertes ;
 * - les échéances 30/60/90 jours sont cumulatives et ne portent que
 *   sur les aides ouvertes dont la date limite est connue et future ;
 * - les compteurs métiers peuvent se chevaucher (une aide peut
 *   concerner plusieurs métiers) : leur somme ne vaut pas un total.
 */

export interface RepartitionBarometre {
  label: string;
  count: number;
  /** Part de la base de la répartition, en % arrondi à 0,1 point. */
  part: number;
}

export interface MetierBarometre {
  slug: string;
  label: string;
  /** Aides affichées sur la page métier (plafonnées, voir artisans.ts). */
  displayedCount: number;
  /** Aides liées à l'activité du métier, avant plafonnement d'affichage. */
  activityCount: number;
}

export interface SyntheseBarometre {
  /** Date du calcul, ISO. Le mois affiché en dérive, jamais l'inverse. */
  dateCalcul: string;
  /** Mois du calcul, ex. « décembre 2026 ». */
  moisLabel: string;
  totalFiches: number;
  ouvertes: number;
  aVenir: number;
  introuvables: number;
  cloturees: number;
  /** Statut null ou inconnu : compté à part pour que la somme soit exacte. */
  statutInconnu: number;
  /** Échéances cumulatives parmi les aides ouvertes. */
  ferment30Jours: number;
  ferment60Jours: number;
  ferment90Jours: number;
  ouvertesSansDateLimite: number;
  /** Part des ouvertes sans date limite publiée, en % arrondi à 0,1 point. */
  partSansDateLimite: number;
  /** Ouvertes dont la date limite connue est déjà passée au calcul. */
  ouvertesDateLimitePassee: number;
  /** Répartitions sur les aides ouvertes, sommes = ouvertes. */
  parSecteur: RepartitionBarometre[];
  parRegion: RepartitionBarometre[];
  metiers: MetierBarometre[];
}

export interface OptionsBarometre {
  secteur: (valeur: string | null) => string;
  region: (valeur: string | null) => string;
  metiers: MetierBarometre[];
}

const JOUR_MS = 24 * 60 * 60 * 1000;

function debutJour(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * Jours restants avant la date limite, null si date absente ou
 * invalide. Même règle que joursRestants (echeances.ts), dupliquée
 * ici pour garder ce module pur sans import runtime croisé.
 */
function joursRestants(dateLimite: string | null, maintenant: Date): number | null {
  if (!dateLimite) return null;
  const limite = new Date(dateLimite);
  if (Number.isNaN(limite.getTime())) return null;
  return Math.round((debutJour(limite) - debutJour(maintenant)) / JOUR_MS);
}

/** Mois du calcul en français, ex. « décembre 2026 ». */
export function libelleMois(date: Date): string {
  return new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function partPourcent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function repartition(
  aides: Aide[],
  cle: (aide: Aide) => string,
): RepartitionBarometre[] {
  const map = new Map<string, number>();
  for (const aide of aides) {
    const label = cle(aide)?.trim() || 'Non précisé';
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({
      label,
      count,
      part: partPourcent(count, aides.length),
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'fr'));
}

export function syntheseBarometre(
  aides: Aide[],
  maintenant: Date,
  options: OptionsBarometre,
): SyntheseBarometre {
  const ouvertes = aides.filter((aide) => aide.statut === 'ouverte');

  const jours = ouvertes.map((aide) => joursRestants(aide.date_limite, maintenant));
  const fermentSous = (max: number) =>
    jours.filter((j) => j !== null && j >= 0 && j <= max).length;
  const sansDate = jours.filter((j) => j === null).length;

  return {
    dateCalcul: maintenant.toISOString(),
    moisLabel: libelleMois(maintenant),
    totalFiches: aides.length,
    ouvertes: ouvertes.length,
    aVenir: aides.filter((aide) => aide.statut === 'a_venir').length,
    introuvables: aides.filter((aide) => aide.statut === 'introuvable').length,
    cloturees: aides.filter((aide) => aide.statut === 'cloturee').length,
    statutInconnu: aides.filter(
      (aide) =>
        aide.statut !== 'ouverte' &&
        aide.statut !== 'a_venir' &&
        aide.statut !== 'introuvable' &&
        aide.statut !== 'cloturee',
    ).length,
    ferment30Jours: fermentSous(30),
    ferment60Jours: fermentSous(60),
    ferment90Jours: fermentSous(90),
    ouvertesSansDateLimite: sansDate,
    partSansDateLimite: partPourcent(sansDate, ouvertes.length),
    ouvertesDateLimitePassee: jours.filter((j) => j !== null && j < 0).length,
    parSecteur: repartition(ouvertes, (aide) => options.secteur(aide.secteur)),
    parRegion: repartition(ouvertes, (aide) => options.region(aide.region)),
    metiers: options.metiers,
  };
}
