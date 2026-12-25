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
