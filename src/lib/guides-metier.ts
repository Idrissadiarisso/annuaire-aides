import type { Aide } from './supabase';
import type { MetierDefinition, MetierSelection } from './artisans';
import type { SyntheseMetier } from './artisans-synthese';

/**
 * Format « guide daté » des pages métier artisans :
 * « Aides <métier> <année> : montants et échéances ».
 *
 * Le guide renforce la page métier existante (/artisans/<métier>#guide),
 * il ne crée aucune URL concurrente : une seule page par métier, que les
 * blogs peuvent citer avec sa date de synthèse. Logique pure et testable,
 * aucun accès base : les pages lisent le catalogue partagé et la synthèse
 * datée déjà calculée (artisans-synthese.ts), puis assemblent ici.
 *
 * Règles d'honnêteté :
 * - les montants sont les résumés publiés par la source, repris tels
 *   quels, jamais interprétés, additionnés ni garantis ; quand la fiche
 *   n'en publie pas, on le dit au lieu d'inventer un chiffre ;
 * - le tableau porte sur les aides affichées de la page (plafond
 *   d'affichage inclus) et le périmètre est nommé dans l'interface ;
 *   les compteurs d'échéances viennent de la synthèse, calculée sur la
 *   sélection complète du métier ;
 * - une date limite absente ne veut pas dire aide permanente, une date
 *   dépassée est signalée comme à revérifier, jamais présentée comme
 *   encore ouverte ;
 * - aucun prix, aucune promesse d'éligibilité : l'organisme décide, le
 *   lien officiel gratuit est donné pour chaque aide.
 */

/**
 * Année du guide : en novembre-décembre, le guide vise l'année qui
 * commence (le 25 décembre 2026, le guide est celui de 2027) ; le reste
 * de l'année, c'est l'année en cours. L'année affichée suit donc la
 * date de génération de la synthèse, jamais une constante figée.
 */
export function anneeGuide(dateGeneration: Date): number {
  const mois = dateGeneration.getUTCMonth(); // 0 = janvier
  return dateGeneration.getUTCFullYear() + (mois >= 10 ? 1 : 0);
}

export function titreGuide(metier: MetierDefinition, annee: number): string {
  return `Aides ${metier.shortLabel} ${annee} : montants et échéances`;
}

export function formatDateFrGuide(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

// Même règle que joursRestants (echeances.ts / artisans-synthese.ts),
// dupliquée ici pour garder ce module pur et testable en Node.
const JOUR_MS = 24 * 60 * 60 * 1000;
function joursRestants(dateLimite: string | null, maintenant: Date): number | null {
  if (!dateLimite) return null;
  const limite = new Date(dateLimite);
  if (Number.isNaN(limite.getTime())) return null;
  const debut = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((debut(limite) - debut(maintenant)) / JOUR_MS);
}

export type EcheanceGuide =
  | { type: 'ferme'; dateLimite: string; joursRestants: number }
  | { type: 'a_venir'; dateOuverture: string | null; dateLimite: string | null }
  | { type: 'sans_date_limite' }
  | { type: 'date_depassee'; dateLimite: string };

export interface LigneGuide {
  aide: Aide;
  /** 'activite' = liée au métier, 'generique' = aide entreprise. */
  perimetre: 'activite' | 'generique';
  /** Résumé de montant publié par la source, tel quel ; null si absent. */
  montant: string | null;
  echeance: EcheanceGuide;
}

function echeanceDe(aide: Aide, maintenant: Date): EcheanceGuide {
  if (aide.statut === 'a_venir') {
    return {
      type: 'a_venir',
      dateOuverture: aide.date_ouverture,
      dateLimite: aide.date_limite,
    };
  }
  const jours = joursRestants(aide.date_limite, maintenant);
  if (jours === null || !aide.date_limite) return { type: 'sans_date_limite' };
  if (jours < 0) return { type: 'date_depassee', dateLimite: aide.date_limite };
  return { type: 'ferme', dateLimite: aide.date_limite, joursRestants: jours };
}

// Ordre du tableau : d'abord ce qui ferme bientôt (le plus urgent en
// haut), puis les aides à venir, puis celles sans date limite publiée,
// enfin les dates dépassées à revérifier.
const RANG_ECHEANCE: Record<EcheanceGuide['type'], number> = {
  ferme: 0,
  a_venir: 1,
  sans_date_limite: 2,
  date_depassee: 3,
};

function cleTriEcheance(echeance: EcheanceGuide): number {
  switch (echeance.type) {
    case 'ferme':
      return echeance.joursRestants;
    case 'a_venir': {
      const ouverture = echeance.dateOuverture
        ? new Date(echeance.dateOuverture).getTime()
        : Number.POSITIVE_INFINITY;
      return Number.isNaN(ouverture) ? Number.POSITIVE_INFINITY : ouverture;
    }
    case 'date_depassee':
      return new Date(echeance.dateLimite).getTime();
    default:
      return 0;
  }
}

/**
 * Lignes du tableau « montants et échéances » : les aides affichées de
 * la page métier, triées par échéance. Le périmètre (activité ou aide
 * entreprise générique) est conservé pour être nommé dans le tableau.
 */
export function lignesGuide(
  selection: MetierSelection,
  maintenant = new Date(),
): LigneGuide[] {
  const activiteIds = new Set(selection.activity.map((item) => item.aide.id));
  return selection.displayed
    .map((item) => ({
      aide: item.aide,
      perimetre: activiteIds.has(item.aide.id)
        ? ('activite' as const)
        : ('generique' as const),
      montant: (item.aide.montant_resume ?? '').replace(/\s+/g, ' ').trim() || null,
      echeance: echeanceDe(item.aide, maintenant),
    }))
    .sort(
      (a, b) =>
        RANG_ECHEANCE[a.echeance.type] - RANG_ECHEANCE[b.echeance.type] ||
        cleTriEcheance(a.echeance) - cleTriEcheance(b.echeance) ||
        a.aide.titre_seo.localeCompare(b.aide.titre_seo, 'fr'),
    );
}

export interface GuideMetier {
  annee: number;
  titre: string;
  /** Date de génération de la synthèse, formatée en français. */
  dateMaj: string;
  lignes: LigneGuide[];
  /** Phrase prête à citer par un blog, datée et sourcée. */
  phraseCitable: string;
  /** Référence complète à copier pour citer le guide. */
  citation: string;
}

export function guideMetier(
  selection: MetierSelection,
  synthese: SyntheseMetier,
  dateGeneration: Date,
): GuideMetier {
  const annee = anneeGuide(dateGeneration);
  const titre = titreGuide(selection.metier, annee);
  const dateMaj = formatDateFrGuide(dateGeneration.toISOString()) ?? '';
  const url = `https://www.radaraides.fr/artisans/${selection.metier.slug}#guide`;

  const phraseCitable =
    `Au ${dateMaj}, Radar Aides affiche ${synthese.affichees} aides pour les ` +
    `${selection.metier.shortLabel} (${synthese.ouvertesAffichees} ouvertes` +
    `${synthese.aVenirAffichees > 0 ? `, ${synthese.aVenirAffichees} à venir` : ''}), ` +
    `dont ${synthese.echeances30Jours} qui ferment sous 30 jours et ` +
    `${synthese.echeances90Jours} sous 90 jours dans la sélection complète du métier. ` +
    `${synthese.avecMontantAffichees} des aides affichées publient un résumé de montant ; ` +
    `${synthese.ouvertesSansDateLimiteAffichees} aides ouvertes affichées n'ont pas de ` +
    `date limite publiée.`;

  const citation =
    `Radar Aides, « ${titre} », synthèse du ${dateMaj}, ${url} — ` +
    `site privé d'information, non officiel ; vérifier conditions, montants ` +
    `et dates sur le site officiel de chaque aide (lien gratuit sur la page).`;

  return {
    annee,
    titre,
    dateMaj,
    lignes: lignesGuide(selection, dateGeneration),
    phraseCitable,
    citation,
  };
}

/** Méthode affichée dans le guide : comment les chiffres sont produits. */
export const METHODE_GUIDE: string[] = [
  'Source : les dispositifs du catalogue Radar Aides, construit à partir des données publiques d’Aides-territoires, avec pour chaque fiche le statut, les dates connues et le lien officiel.',
  'Sélection par métier : signaux explicites dans le titre, la description ou le secteur de la fiche (toiture, chauffage, bâtiment, création…), plus quelques aides entreprise génériques signalées comme telles dans le tableau.',
  'Montants : le résumé publié par la source, repris tel quel. Radar Aides ne calcule, n’additionne et ne garantit aucun montant.',
  'Échéances : date limite publiée par la source quand elle existe, statut revérifié contre la liste vivante de la source ; synthèse régénérée chaque semaine, la date affichée est celle du calcul.',
  'Lien officiel gratuit pour chaque aide, avant toute autre option : le dépôt se fait auprès de l’organisme, gratuitement.',
];

/** Limites affichées dans le guide, sans les cacher. */
export const LIMITES_GUIDE: string[] = [
  'Radar Aides est un site privé d’information, non officiel : il ne remplace ni l’organisme instructeur, ni un conseiller.',
  'Aucune éligibilité n’est garantie : les critères, le bénéficiaire exact (parfois le client qui finance les travaux, pas l’entreprise) et la décision appartiennent à l’organisme.',
  'Une date limite absente ne veut pas dire aide permanente : beaucoup de dispositifs n’en publient pas, ils peuvent fermer sans préavis sur cette page.',
  'Le tableau montre les aides affichées de la page métier (sélection plafonnée) ; les compteurs d’échéances portent sur la sélection complète du métier, le périmètre est nommé à chaque chiffre.',
  'Les conditions peuvent changer entre deux régénérations hebdomadaires : la fiche officielle fait foi au moment du dépôt.',
];
