import type { Aide } from './supabase';

// Même règle que estAideDisponible (supabase.ts), dupliquée ici pour
// garder ce module pur et testable sans instancier le client Supabase.
function estDisponible(aide: Pick<Aide, 'statut'>): boolean {
  return aide.statut !== 'introuvable' && aide.statut !== 'cloturee';
}

/**
 * Page /echeances : aides ouvertes dont la date limite approche.
 * Logique pure, testable, aucun accès base : la page lit le catalogue
 * partagé (colonnes listes) et filtre en mémoire.
 */

export interface HorizonEcheances {
  id: '7-jours' | '30-jours' | '90-jours';
  label: string;
  aides: Aide[];
}

export interface SyntheseEcheances {
  horizons: HorizonEcheances[];
  total90Jours: number;
  total30Jours: number;
  total7Jours: number;
  ouvertesSansDateLimite: number;
  ouvertesTotal: number;
  parSecteur: { secteur: string; count: number }[];
  parRegion: { region: string; count: number }[];
}

const JOUR_MS = 24 * 60 * 60 * 1000;

function debutJour(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** Jours restants avant la date limite, null si date absente ou invalide. */
export function joursRestants(dateLimite: string | null, maintenant: Date): number | null {
  if (!dateLimite) return null;
  const limite = new Date(dateLimite);
  if (Number.isNaN(limite.getTime())) return null;
  return Math.round((debutJour(limite) - debutJour(maintenant)) / JOUR_MS);
}

export interface NormaliseursEcheances {
  secteur: (valeur: string | null) => string;
  region: (valeur: string | null) => string;
}

export function syntheseEcheances(
  aides: Aide[],
  maintenant = new Date(),
  normaliseurs: NormaliseursEcheances = {
    secteur: (valeur) => valeur?.trim() || 'Non précisé',
    region: (valeur) => valeur?.trim() || 'Non précisé',
  },
): SyntheseEcheances {
  const disponibles = aides.filter(estDisponible);
  const ouvertes = disponibles.filter((aide) => aide.statut === 'ouverte');

  const avecEcheance = ouvertes
    .map((aide) => ({ aide, jours: joursRestants(aide.date_limite, maintenant) }))
    .filter(
      (item): item is { aide: Aide; jours: number } =>
        item.jours !== null && item.jours >= 0 && item.jours <= 90,
    )
    .sort((a, b) => a.jours - b.jours || a.aide.titre_seo.localeCompare(b.aide.titre_seo, 'fr'));

  const dans = (max: number) => avecEcheance.filter((item) => item.jours <= max).map((i) => i.aide);
  const entre = (min: number, max: number) =>
    avecEcheance.filter((item) => item.jours > min && item.jours <= max).map((i) => i.aide);

  const compter = (cle: (aide: Aide) => string) => {
    const map = new Map<string, number>();
    for (const { aide } of avecEcheance) {
      const valeur = cle(aide)?.trim() || 'Non précisé';
      map.set(valeur, (map.get(valeur) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([nom, count]) => ({ nom, count }))
      .sort((a, b) => b.count - a.count || a.nom.localeCompare(b.nom, 'fr'));
  };

  return {
    horizons: [
      { id: '7-jours', label: 'Ferme sous 7 jours', aides: dans(7) },
      { id: '30-jours', label: 'Ferme sous 30 jours', aides: entre(7, 30) },
      { id: '90-jours', label: 'Ferme sous 90 jours', aides: entre(30, 90) },
    ],
    total7Jours: dans(7).length,
    total30Jours: dans(30).length,
    total90Jours: avecEcheance.length,
    ouvertesSansDateLimite: ouvertes.filter(
      (aide) => joursRestants(aide.date_limite, maintenant) === null,
    ).length,
    ouvertesTotal: ouvertes.length,
    // Regroupement sur les libellés normalisés affichés : les champs
    // libres de la source (« Environnement », « Énergie »…) convergent
    // vers un seul libellé, sans doublon, somme = total90Jours.
    parSecteur: compter((aide) => normaliseurs.secteur(aide.secteur)).map(({ nom, count }) => ({
      secteur: nom,
      count,
    })),
    parRegion: compter((aide) => normaliseurs.region(aide.region)).map(({ nom, count }) => ({
      region: nom,
      count,
    })),
  };
}

/** Horizon de la page /echeances : au-delà, pas de lien « ferme bientôt ». */
export const HORIZON_ECHEANCE_JOURS = 90;

/**
 * Maillage : jours restants si l'aide est ouverte et ferme dans
 * l'horizon, sinon null (pas de date, date passée, à venir, clôturée…).
 * Un lien vers /echeances n'apparaît que sur ce signal réel.
 */
export function echeanceProche(
  aide: Pick<Aide, 'statut' | 'date_limite'>,
  maintenant: Date,
  horizonJours: number = HORIZON_ECHEANCE_JOURS,
): number | null {
  if (aide.statut !== 'ouverte') return null;
  const jours = joursRestants(aide.date_limite, maintenant);
  if (jours === null || jours < 0 || jours > horizonJours) return null;
  return jours;
}

export interface FraicheurCatalogue {
  total: number;
  ouvertes: number;
  aVenir: number;
  /** Clôturées ou introuvables : retirées des listes, fiche en accès direct. */
  retirees: number;
  /** Fiches portant une date de vérification exploitable (passée). */
  avecDateVerification: number;
  /** Vérification la plus récente d'une fiche, ISO, null si aucune. */
  derniereVerification: string | null;
  /** Fiches vérifiées dans les 30 jours précédant `maintenant`. */
  verifiees30Jours: number;
  ouvertesSansDateLimite: number;
}

/**
 * Chiffres de fraîcheur calculés depuis le catalogue partagé, pour la
 * page /methode. Rien d'inventé : dates invalides ou futures ignorées
 * (une date de vérification future serait une anomalie de données, pas
 * une preuve de fraîcheur), compteurs = comptages directs.
 */
export function fraicheurCatalogue(
  aides: Aide[],
  maintenant: Date,
): FraicheurCatalogue {
  let ouvertes = 0;
  let aVenir = 0;
  let retirees = 0;
  let avecDateVerification = 0;
  let verifiees30Jours = 0;
  let ouvertesSansDateLimite = 0;
  let derniereVerificationMs: number | null = null;

  for (const aide of aides) {
    if (aide.statut === 'ouverte') {
      ouvertes += 1;
      if (joursRestants(aide.date_limite, maintenant) === null) {
        ouvertesSansDateLimite += 1;
      }
    } else if (aide.statut === 'a_venir') {
      aVenir += 1;
    } else if (aide.statut === 'cloturee' || aide.statut === 'introuvable') {
      retirees += 1;
    }

    if (aide.date_verification) {
      const ms = new Date(aide.date_verification).getTime();
      if (!Number.isNaN(ms) && ms <= maintenant.getTime()) {
        avecDateVerification += 1;
        if (derniereVerificationMs === null || ms > derniereVerificationMs) {
          derniereVerificationMs = ms;
        }
        if (maintenant.getTime() - ms <= 30 * JOUR_MS) {
          verifiees30Jours += 1;
        }
      }
    }
  }

  return {
    total: aides.length,
    ouvertes,
    aVenir,
    retirees,
    avecDateVerification,
    derniereVerification:
      derniereVerificationMs === null
        ? null
        : new Date(derniereVerificationMs).toISOString(),
    verifiees30Jours,
    ouvertesSansDateLimite,
  };
}
