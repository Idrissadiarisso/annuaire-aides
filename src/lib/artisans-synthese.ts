import type { Aide } from './supabase';
import type { MetierSelection, ScoredAide } from './artisans';

/**
 * Synthèses datées des pages piliers artisans.
 *
 * Logique pure et testable, aucun accès base : les pages lisent le
 * catalogue partagé (colonnes listes, cache hebdomadaire) et calculent
 * ici. Règles d'honnêteté :
 * - les échéances et répartitions portent sur la sélection complète du
 *   métier (activityAll + genericAll), pas sur les seules cartes
 *   affichées, et le périmètre est nommé dans l'interface ;
 * - une échéance proche = aide au statut « ouverte » dont la date
 *   limite tombe sous 30 / 90 jours à la date de génération, même
 *   règle que la page /echeances ;
 * - aucun montant n'est interprété ni additionné : on compte les
 *   fiches qui publient un résumé de montant, on affiche ce résumé
 *   tel quel quand il existe ;
 * - les répartitions regroupent sur les libellés normalisés affichés,
 *   sommes égales au total du périmètre.
 */

export interface EcheanceMetier {
  aide: Aide;
  joursRestants: number;
  /** 'activite' = liée au métier, 'generique' = aide entreprise. */
  perimetre: 'activite' | 'generique';
}

export interface SyntheseMetier {
  /** Cartes affichées sur la page (plafond d'affichage inclus). */
  affichees: number;
  /** Aides liées à l'activité, sélection complète. */
  activite: number;
  /** Aides entreprise génériques affichées. */
  generiquesAffichees: number;
  ouvertesAffichees: number;
  aVenirAffichees: number;
  /** Parmi les affichées ouvertes : date limite non publiée. */
  ouvertesSansDateLimiteAffichees: number;
  /** Parmi les affichées : résumé de montant publié par la source. */
  avecMontantAffichees: number;
  /** Sélection complète, statut ouverte, date limite sous 30 jours. */
  echeances30Jours: number;
  /** Sélection complète, statut ouverte, date limite sous 90 jours. */
  echeances90Jours: number;
  /** Échéances sous 30 / 90 jours, aides liées à l'activité uniquement. */
  echeancesActivite30Jours: number;
  echeancesActivite90Jours: number;
  /** Échéances sous 30 / 90 jours, aides entreprise génériques uniquement. */
  echeancesGeneriques30Jours: number;
  echeancesGeneriques90Jours: number;
  /** Toutes les échéances sous 90 jours, triées par date croissante. */
  prochainesEcheances: EcheanceMetier[];
  /** Répartition des aides liées à l'activité, somme = activite. */
  parRegionActivite: { region: string; count: number }[];
  parSecteurActivite: { secteur: string; count: number }[];
}

export interface NormaliseursSynthese {
  secteur: (valeur: string | null) => string;
  region: (valeur: string | null) => string;
}

// Même règle que joursRestants (echeances.ts), dupliquée ici pour
// garder ce module pur et testable en Node sans résolution d'extension.
const JOUR_MS = 24 * 60 * 60 * 1000;
function joursRestants(dateLimite: string | null, maintenant: Date): number | null {
  if (!dateLimite) return null;
  const limite = new Date(dateLimite);
  if (Number.isNaN(limite.getTime())) return null;
  const debut = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((debut(limite) - debut(maintenant)) / JOUR_MS);
}

const NORMALISEURS_DEFAUT: NormaliseursSynthese = {
  secteur: (valeur) => valeur?.trim() || 'Non précisé',
  region: (valeur) => valeur?.trim() || 'Non précisé',
};

function compterPar(
  items: ScoredAide[],
  cle: (aide: Aide) => string,
): { nom: string; count: number }[] {
  const map = new Map<string, number>();
  for (const { aide } of items) {
    const valeur = cle(aide)?.trim() || 'Non précisé';
    map.set(valeur, (map.get(valeur) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([nom, count]) => ({ nom, count }))
    .sort((a, b) => b.count - a.count || a.nom.localeCompare(b.nom, 'fr'));
}

export function syntheseMetier(
  selection: MetierSelection,
  maintenant = new Date(),
  normaliseurs: NormaliseursSynthese = NORMALISEURS_DEFAUT,
): SyntheseMetier {
  const { displayed, activityAll, genericAll } = selection;

  const prochainesEcheances: EcheanceMetier[] = [
    ...activityAll.map((item) => ({ item, perimetre: 'activite' as const })),
    ...genericAll.map((item) => ({ item, perimetre: 'generique' as const })),
  ]
    .filter(({ item }) => item.aide.statut === 'ouverte')
    .map(({ item, perimetre }) => ({
      aide: item.aide,
      joursRestants: joursRestants(item.aide.date_limite, maintenant),
      perimetre,
    }))
    .filter(
      (echeance): echeance is EcheanceMetier =>
        echeance.joursRestants !== null &&
        echeance.joursRestants >= 0 &&
        echeance.joursRestants <= 90,
    )
    .sort(
      (a, b) =>
        a.joursRestants - b.joursRestants ||
        a.aide.titre_seo.localeCompare(b.aide.titre_seo, 'fr'),
    );

  const ouvertesAffichees = displayed.filter((item) => item.aide.statut === 'ouverte');

  return {
    affichees: displayed.length,
    activite: activityAll.length,
    generiquesAffichees: selection.generic.length,
    ouvertesAffichees: ouvertesAffichees.length,
    aVenirAffichees: displayed.filter((item) => item.aide.statut === 'a_venir').length,
    ouvertesSansDateLimiteAffichees: ouvertesAffichees.filter(
      (item) => joursRestants(item.aide.date_limite, maintenant) === null,
    ).length,
    avecMontantAffichees: displayed.filter(
      (item) => (item.aide.montant_resume ?? '').trim().length > 0,
    ).length,
    echeances30Jours: prochainesEcheances.filter((e) => e.joursRestants <= 30).length,
    echeances90Jours: prochainesEcheances.length,
    echeancesActivite30Jours: prochainesEcheances.filter(
      (e) => e.perimetre === 'activite' && e.joursRestants <= 30,
    ).length,
    echeancesActivite90Jours: prochainesEcheances.filter(
      (e) => e.perimetre === 'activite',
    ).length,
    echeancesGeneriques30Jours: prochainesEcheances.filter(
      (e) => e.perimetre === 'generique' && e.joursRestants <= 30,
    ).length,
    echeancesGeneriques90Jours: prochainesEcheances.filter(
      (e) => e.perimetre === 'generique',
    ).length,
    prochainesEcheances,
    parRegionActivite: compterPar(activityAll, (aide) =>
      normaliseurs.region(aide.region),
    ).map(({ nom, count }) => ({ region: nom, count })),
    parSecteurActivite: compterPar(activityAll, (aide) =>
      normaliseurs.secteur(aide.secteur),
    ).map(({ nom, count }) => ({ secteur: nom, count })),
  };
}

export interface SyntheseArtisans {
  metiersQualifies: number;
  /** Aides distinctes affichées sur l'ensemble des pages métier. */
  aidesDistinctesAffichees: number;
  /** Aides distinctes (sélections complètes) fermant sous 30 jours. */
  echeances30JoursDistinctes: number;
  /** Aides distinctes (sélections complètes) fermant sous 90 jours. */
  echeances90JoursDistinctes: number;
  parMetier: { slug: string; label: string; synthese: SyntheseMetier }[];
}

/**
 * Synthèse du hub /artisans. Une même aide peut apparaître dans
 * plusieurs métiers : les totaux du hub sont dédoublonnés par id,
 * jamais une simple somme des pages métier.
 */
export function syntheseArtisans(
  selections: MetierSelection[],
  maintenant = new Date(),
  normaliseurs: NormaliseursSynthese = NORMALISEURS_DEFAUT,
): SyntheseArtisans {
  const parMetier = selections.map((selection) => ({
    slug: selection.metier.slug,
    label: selection.metier.label,
    synthese: syntheseMetier(selection, maintenant, normaliseurs),
  }));

  const afficheesDistinctes = new Set<number>();
  for (const selection of selections) {
    for (const item of selection.displayed) afficheesDistinctes.add(item.aide.id);
  }

  const echeancesDistinctes = (maxJours: number) => {
    const ids = new Set<number>();
    for (const { synthese } of parMetier) {
      for (const echeance of synthese.prochainesEcheances) {
        if (echeance.joursRestants <= maxJours) ids.add(echeance.aide.id);
      }
    }
    return ids.size;
  };

  return {
    metiersQualifies: selections.length,
    aidesDistinctesAffichees: afficheesDistinctes.size,
    echeances30JoursDistinctes: echeancesDistinctes(30),
    echeances90JoursDistinctes: echeancesDistinctes(90),
    parMetier,
  };
}
