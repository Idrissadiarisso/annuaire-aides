import type { Aide } from './supabase';

function estAideDisponible(aide: Pick<Aide, 'statut'>): boolean {
  return aide.statut !== 'introuvable' && aide.statut !== 'cloturee';
}

export type MetierSlug =
  | 'couvreurs'
  | 'chauffagistes'
  | 'artisans-batiment'
  | 'createurs-repreneurs'
  | 'plombiers'
  | 'electriciens'
  | 'menuisiers'
  | 'paysagistes';

export interface MetierDefinition {
  slug: MetierSlug;
  label: string;
  shortLabel: string;
  priority: 'prioritaire' | 'extension';
  profile: 'artisan_commercant' | 'createur_repreneur';
  alertSecteur: string;
  title: string;
  description: string;
  intro: string;
  activityHeading: string;
  activityNote: string;
  genericHeading: string;
  automationNote: string;
  strongTerms: string[];
  adjacentTerms: string[];
  excludedTerms: string[];
  genericNeedBoosts: string[];
}

export interface ScoredAide {
  aide: Aide;
  score: number;
  specific: boolean;
  adjacent: boolean;
  reasons: string[];
}

export interface MetierSelection {
  metier: MetierDefinition;
  activity: ScoredAide[];
  generic: ScoredAide[];
  displayed: ScoredAide[];
  activityCount: number;
  specificCount: number;
  genericCount: number;
  qualified: boolean;
  qualificationReasons: string[];
}

/**
 * Garde-fous anti-pages fines. Une page métier n'est générée, indexable et
 * mise au sitemap que si la base contient assez d'aides réellement liées à
 * l'activité. Les aides génériques entreprise ne suffisent jamais à elles
 * seules à créer une page.
 */
export const ARTISAN_PAGE_THRESHOLDS = {
  minDisplayed: 12,
  minActivity: 6,
  minSpecific: 2,
  minExtensionActivity: 10,
  maxActivityDisplayed: 18,
  maxGenericDisplayed: 6,
} as const;

export const METIERS: MetierDefinition[] = [
  {
    slug: 'couvreurs',
    label: 'Couvreurs',
    shortLabel: 'couvreurs',
    priority: 'prioritaire',
    profile: 'artisan_commercant',
    alertSecteur: 'Bâtiment',
    title: 'Aides pour couvreurs et entreprises de couverture',
    description:
      'Aides publiques liées à la toiture, au photovoltaïque, au BTP et au développement des entreprises de couverture, avec liens officiels gratuits.',
    intro:
      'Cette sélection regroupe les dispositifs de la base Radar Aides qui concernent directement la toiture ou, plus largement, l’activité d’une entreprise de couverture : travaux et équipements, formation, développement et investissement. Le bénéficiaire exact reste celui indiqué par l’organisme : certaines aides visent l’entreprise qui réalise le projet, d’autres le client qui finance les travaux.',
    activityHeading: 'Aides liées à la toiture et à l’activité couverture',
    activityNote:
      'Classées par signaux explicites dans le titre, la description ou le secteur de la fiche. Vérifiez toujours le bénéficiaire et les conditions sur le site officiel.',
    genericHeading: 'Aides entreprise utiles à une entreprise de couverture',
    automationNote:
      'Côté commercial, une entreprise de couverture perd souvent des chantiers faute de réponse rapide ou de relance des devis sans réponse. Radar Aides prépare aussi, à terme, un système de réponse aux demandes, récupération d’appels manqués, relance de devis et demande d’avis Google. Aucune promesse de clients : l’objectif est de mieux traiter les demandes déjà reçues.',
    strongTerms: ['couvreur', 'couvreurs', 'toiture', 'zinguerie', 'charpente', 'ardoise', 'tuiles'],
    adjacentTerms: ['btp', 'batiment', 'construction', 'renovation', 'isolation', 'photovoltaique', 'panneaux solaires'],
    excludedTerms: ['couverture 4g', 'tres haut debit', 'thd'],
    genericNeedBoosts: ['equipement', 'materiel', 'vehicule', 'utilitaire', 'formation', 'apprentissage', 'investissement'],
  },
  {
    slug: 'chauffagistes',
    label: 'Chauffagistes',
    shortLabel: 'chauffagistes',
    priority: 'prioritaire',
    profile: 'artisan_commercant',
    alertSecteur: 'Énerg',
    title: 'Aides pour chauffagistes et entreprises de chauffage-climatisation',
    description:
      'Aides publiques liées au chauffage, aux pompes à chaleur, à la géothermie, à la biomasse et au développement des entreprises de chauffage-climatisation.',
    intro:
      'Cette sélection regroupe les dispositifs liés au chauffage, à la production de chaleur renouvelable et à la rénovation énergétique, ainsi que les aides entreprise utiles à une société de chauffage-climatisation. Selon le dispositif, le bénéficiaire peut être votre entreprise ou le client qui finance l’installation : la fiche officielle fait foi.',
    activityHeading: 'Aides liées au chauffage et à la chaleur renouvelable',
    activityNote:
      'Classées par signaux explicites dans le titre, la description ou le secteur. Elles ne signifient pas automatiquement qu’un chauffagiste est le bénéficiaire direct.',
    genericHeading: 'Aides entreprise utiles à une entreprise de chauffage-climatisation',
    automationNote:
      'Côté commercial, les demandes de dépannage, devis pompe à chaleur ou chaudière et entretiens annuels se perdent vite sans réponse immédiate ni relances. Radar Aides prépare aussi, à terme, un système de réponse rapide, récupération d’appels manqués, relance de devis et d’entretiens, et demande d’avis Google. Aucune promesse de clients : l’objectif est de mieux traiter les demandes déjà reçues.',
    strongTerms: ['chauffagiste', 'chauffagistes', 'chauffage', 'chaudiere', 'pompe a chaleur', 'climatisation', 'genie climatique'],
    adjacentTerms: ['thermique', 'geothermie', 'biomasse', 'renovation energetique', 'efficacite energetique', 'reseaux de chaleur', 'froid'],
    excludedTerms: [],
    genericNeedBoosts: ['equipement', 'materiel', 'vehicule', 'utilitaire', 'formation', 'apprentissage', 'investissement'],
  },
  {
    slug: 'artisans-batiment',
    label: 'Artisans du bâtiment',
    shortLabel: 'artisans du bâtiment',
    priority: 'prioritaire',
    profile: 'artisan_commercant',
    alertSecteur: 'Bâtiment',
    title: 'Aides pour artisans du bâtiment et entreprises du BTP',
    description:
      'Aides publiques pour artisans du bâtiment et entreprises du BTP : travaux, formation, équipements, rénovation, investissement et développement.',
    intro:
      'Cette page regroupe les aides de la base qui concernent le bâtiment, la construction et la rénovation, ainsi que les aides entreprise utiles aux artisans du BTP. Elle complète les fiches détaillées sans les remplacer : conditions, bénéficiaires et dates doivent être confirmés auprès de l’organisme.',
    activityHeading: 'Aides liées au bâtiment, au BTP et à la rénovation',
    activityNote:
      'Classées par signaux explicites dans le titre, la description ou le secteur de la fiche.',
    genericHeading: 'Aides entreprise utiles aux artisans du bâtiment',
    automationNote:
      'Côté commercial, les artisans du bâtiment reçoivent souvent leurs demandes pendant les chantiers. Un système de réponse rapide, récupération d’appels manqués, relance de devis sans réponse et demande d’avis Google peut éviter des pertes silencieuses. Aucune promesse de clients : l’objectif est de mieux traiter les demandes déjà reçues.',
    strongTerms: ['btp', 'batiment', 'construction', 'artisan du batiment', 'artisans du batiment'],
    adjacentTerms: ['renovation', 'chantier', 'travaux', 'isolation', 'energie'],
    excludedTerms: ['logement locatif social', 'architecture'],
    genericNeedBoosts: ['equipement', 'materiel', 'vehicule', 'utilitaire', 'formation', 'apprentissage', 'investissement'],
  },
  {
    slug: 'createurs-repreneurs',
    label: 'Créateurs et repreneurs',
    shortLabel: 'créateurs et repreneurs',
    priority: 'prioritaire',
    profile: 'createur_repreneur',
    alertSecteur: "création d'entreprise",
    title: 'Aides pour créateurs et repreneurs d’entreprise',
    description:
      'Aides publiques pour créer ou reprendre une entreprise : prêts d’honneur, installation, accompagnement, financement et développement.',
    intro:
      'Cette sélection regroupe les dispositifs de création, reprise, installation et accompagnement présents dans la base, ainsi que les aides entreprise utiles au démarrage. Elle ne remplace ni l’accompagnement d’un réseau spécialisé, ni la vérification des critères auprès de l’organisme.',
    activityHeading: 'Aides liées à la création, à la reprise et à l’installation',
    activityNote:
      'Classées par signaux explicites de création, reprise, installation ou accompagnement dans la fiche.',
    genericHeading: 'Aides entreprise utiles au démarrage',
    automationNote:
      'Une fois l’activité lancée, les premières demandes comptent double : réponse rapide, appels manqués récupérés, devis relancés et avis Google demandés au bon moment. Radar Aides prépare aussi, à terme, ce type de système pour les artisans et petites entreprises. Aucune promesse de clients : l’objectif est de mieux traiter les demandes déjà reçues.',
    strongTerms: [
      "creation d'entreprise",
      'creer son entreprise',
      "reprise d'entreprise",
      'reprendre une entreprise',
      "createur d'entreprise",
      'repreneur',
      "pret d'honneur",
      "mon projet d'entreprise",
    ],
    adjacentTerms: [
      'installation',
      'accompagnement des entreprises',
      'developpement des entreprises',
      'entrepreneuriat',
      'jeune entreprise',
      'creation',
      'reprise',
    ],
    excludedTerms: ['tiers lieux', 'insertion', 'usines', 'foncier industriel'],
    genericNeedBoosts: ['financement', 'pret', 'installation', 'local', 'investissement', 'developpement', 'formation'],
  },
  {
    slug: 'plombiers',
    label: 'Plombiers',
    shortLabel: 'plombiers',
    priority: 'extension',
    profile: 'artisan_commercant',
    alertSecteur: 'Bâtiment',
    title: 'Aides pour plombiers et entreprises de plomberie',
    description: 'Aides publiques liées à la plomberie, au sanitaire, à l’eau chaude et au développement des entreprises de plomberie.',
    intro: 'Sélection préparée mais publiée seulement si la base contient assez d’aides réellement liées à la plomberie.',
    activityHeading: 'Aides liées à la plomberie et au sanitaire',
    activityNote: 'Classées par signaux explicites dans la fiche.',
    genericHeading: 'Aides entreprise utiles à une entreprise de plomberie',
    automationNote:
      'Côté commercial, réponse rapide, appels manqués récupérés, devis relancés et avis Google peuvent éviter des demandes perdues. Aucune promesse de clients.',
    strongTerms: ['plombier', 'plombiers', 'plomberie'],
    adjacentTerms: ['sanitaire', 'eau chaude', 'btp', 'batiment', 'chauffage'],
    excludedTerms: [],
    genericNeedBoosts: ['equipement', 'materiel', 'vehicule', 'utilitaire', 'formation', 'apprentissage'],
  },
  {
    slug: 'electriciens',
    label: 'Électriciens',
    shortLabel: 'électriciens',
    priority: 'extension',
    profile: 'artisan_commercant',
    alertSecteur: 'Énerg',
    title: 'Aides pour électriciens et entreprises d’électricité',
    description: 'Aides publiques liées à l’électricité, au photovoltaïque, aux bornes de recharge et au développement des entreprises d’électricité.',
    intro: 'Sélection préparée mais publiée seulement si la base contient assez d’aides réellement liées au métier d’électricien.',
    activityHeading: 'Aides liées à l’électricité, au photovoltaïque et à la recharge',
    activityNote: 'Classées par signaux explicites dans la fiche. Le bénéficiaire exact reste à vérifier auprès de l’organisme.',
    genericHeading: 'Aides entreprise utiles à une entreprise d’électricité',
    automationNote:
      'Côté commercial, réponse rapide, appels manqués récupérés, devis relancés et avis Google peuvent éviter des demandes perdues. Aucune promesse de clients.',
    strongTerms: ['electricien', 'electriciens', 'installation electrique'],
    adjacentTerms: ['electricite', 'electrique', 'irve', 'borne de recharge', 'bornes de recharge', 'photovoltaique', 'panneaux solaires', 'btp', 'batiment'],
    excludedTerms: ['hydroelectricite', 'hydro electrique', 'reseaux electriques', 'raccordement electrique'],
    genericNeedBoosts: ['equipement', 'materiel', 'vehicule', 'utilitaire', 'formation', 'apprentissage'],
  },
  {
    slug: 'menuisiers',
    label: 'Menuisiers',
    shortLabel: 'menuisiers',
    priority: 'extension',
    profile: 'artisan_commercant',
    alertSecteur: 'Bâtiment',
    title: 'Aides pour menuisiers et entreprises de menuiserie',
    description: 'Aides publiques liées à la menuiserie, au bois dans le bâtiment, à la rénovation et au développement des entreprises de menuiserie.',
    intro: 'Sélection préparée mais publiée seulement si la base contient assez d’aides réellement liées à la menuiserie.',
    activityHeading: 'Aides liées à la menuiserie et au bois dans le bâtiment',
    activityNote: 'Classées par signaux explicites dans la fiche, hors bois-énergie et filière forestière.',
    genericHeading: 'Aides entreprise utiles à une entreprise de menuiserie',
    automationNote:
      'Côté commercial, réponse rapide, appels manqués récupérés, devis relancés et avis Google peuvent éviter des demandes perdues. Aucune promesse de clients.',
    strongTerms: ['menuisier', 'menuisiers', 'menuiserie'],
    adjacentTerms: ['bois', 'btp', 'batiment', 'renovation'],
    excludedTerms: ['bois energie', 'biomasse', 'chaufferie', 'foret', 'forestiere'],
    genericNeedBoosts: ['equipement', 'materiel', 'atelier', 'vehicule', 'formation', 'apprentissage'],
  },
  {
    slug: 'paysagistes',
    label: 'Paysagistes',
    shortLabel: 'paysagistes',
    priority: 'extension',
    profile: 'artisan_commercant',
    alertSecteur: 'Biodiversité',
    title: 'Aides pour paysagistes et entreprises du paysage',
    description: 'Aides publiques liées au paysage, aux espaces verts, à la végétalisation et au développement des entreprises du paysage.',
    intro: 'Sélection préparée mais publiée seulement si la base contient assez d’aides réellement liées aux entreprises du paysage.',
    activityHeading: 'Aides liées au paysage et aux espaces verts',
    activityNote: 'Classées par signaux explicites dans la fiche.',
    genericHeading: 'Aides entreprise utiles à une entreprise du paysage',
    automationNote:
      'Côté commercial, réponse rapide, appels manqués récupérés, devis relancés et avis Google peuvent éviter des demandes perdues. Aucune promesse de clients.',
    strongTerms: ['paysagiste', 'paysagistes', 'entreprise du paysage'],
    adjacentTerms: ['paysage', 'espaces verts', 'jardin', 'vegetalisation', 'biodiversite'],
    excludedTerms: ['collectivite', 'collectivites', 'territoires'],
    genericNeedBoosts: ['equipement', 'materiel', 'vehicule', 'utilitaire', 'formation', 'apprentissage'],
  },
];

const BUSINESS_TERMS = [
  'entreprise',
  'entreprises',
  'tpe',
  'pme',
  'artisan',
  'artisans',
  'artisanat',
  'commerce',
  'commercant',
  'professionnel',
  'professionnels',
  'entrepreneur',
  'createur',
  'repreneur',
  'independant',
  'micro entreprise',
];

const GENERIC_NEED_TERMS = [
  'investissement',
  'equipement',
  'materiel',
  'vehicule',
  'utilitaire',
  'embauche',
  'apprentissage',
  'apprenti',
  'formation',
  'numerique',
  'digital',
  'local',
  'atelier',
  'tresorerie',
  'modernisation',
  'recrutement',
  'developpement',
  'financement',
  'pret',
];

const HARD_EXCLUDED_TITLE_TERMS = [
  'collectivite',
  'collectivites',
  'commune',
  'communes',
  'intercommunalite',
  'associations',
  'particuliers',
  'menages',
  'logement social',
  'logements sociaux',
  'horizon europe',
  'salle de cinema',
];

const SOFT_EXCLUDED_TERMS = [
  'culture',
  'patrimoine',
  'agricole',
  'agriculture',
  'tourisme',
  'enfance',
  'sante',
  'hopital',
  'universite',
  'recherche',
  'sport',
  'cinema',
];

const GLOBAL_EXCLUDED_TERMS = [
  'contratheque',
  'architecture',
  "ouvrages d'art",
  'construction routiere',
  'diagnostic beton',
  'ouvrages en beton',
];

export function normalizeForMatching(value?: string | null): string {
  const normalized = (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return ` ${normalized} `;
}

function matchingTerms(text: string, terms: string[]): string[] {
  return terms.filter((term) => text.includes(normalizeForMatching(term)));
}

function hasAny(text: string, terms: string[]): boolean {
  return matchingTerms(text, terms).length > 0;
}

export function getMetier(slug: string): MetierDefinition | null {
  return METIERS.find((metier) => metier.slug === slug) ?? null;
}

export function selectAidesForMetier(aides: Aide[], metier: MetierDefinition): MetierSelection {
  const activity: ScoredAide[] = [];
  const generic: ScoredAide[] = [];

  for (const aide of aides) {
    if (!estAideDisponible(aide) || !aide.slug || !aide.lien_officiel) continue;

    const title = normalizeForMatching(aide.titre_seo);
    const meta = normalizeForMatching(aide.meta_description);
    const sector = normalizeForMatching(aide.secteur);
    const head = `${title} ${meta} ${sector}`;
    const content = normalizeForMatching((aide.contenu_markdown ?? '').slice(0, 5000));

    const businessTerms = matchingTerms(head, BUSINESS_TERMS);
    const needTerms = matchingTerms(head, GENERIC_NEED_TERMS);
    const sectorGate = hasAny(sector, [
      'btp',
      'batiment',
      'construction',
      'artisanat',
      'commerce',
      'developpement economique',
    ]);
    const creatorGate =
      metier.slug === 'createurs-repreneurs' && hasAny(head, metier.strongTerms);

    if (businessTerms.length === 0 && !sectorGate && !creatorGate) continue;
    if (hasAny(title, HARD_EXCLUDED_TITLE_TERMS)) continue;
    if (hasAny(head, GLOBAL_EXCLUDED_TERMS)) continue;
    if (hasAny(head, metier.excludedTerms)) continue;
    if (
      hasAny(`${title} ${sector}`, SOFT_EXCLUDED_TERMS) &&
      !hasAny(head, ['artisan', 'artisans', 'artisanat', 'btp', 'batiment'])
    ) {
      continue;
    }

    let activityScore = 0;
    const reasons: string[] = [];
    const strongTitle = matchingTerms(title, metier.strongTerms);
    const strongMeta = matchingTerms(meta, metier.strongTerms);
    const strongSector = matchingTerms(sector, metier.strongTerms);
    const strongContent = matchingTerms(content, metier.strongTerms);
    const adjacentTitle = matchingTerms(title, metier.adjacentTerms);
    const adjacentMeta = matchingTerms(meta, metier.adjacentTerms);
    const adjacentSector = matchingTerms(sector, metier.adjacentTerms);

    activityScore += strongTitle.length * 12;
    activityScore += strongMeta.length * 8;
    activityScore += strongSector.length * 6;
    activityScore += Math.min(4, strongContent.length * 2);
    activityScore += adjacentTitle.length * 5;
    activityScore += adjacentMeta.length * 3;
    activityScore += adjacentSector.length * 3;
    reasons.push(...strongTitle, ...strongMeta, ...strongSector, ...adjacentTitle);

    const specific = strongTitle.length + strongMeta.length + strongSector.length > 0;
    const adjacent = adjacentTitle.length + adjacentMeta.length + adjacentSector.length > 0;

    if (activityScore >= 5 && (specific || adjacent)) {
      activity.push({
        aide,
        score: activityScore,
        specific,
        adjacent,
        reasons: Array.from(new Set(reasons)),
      });
      continue;
    }

    let genericScore = 0;
    if (businessTerms.length > 0) genericScore += 3;
    if (needTerms.length > 0) genericScore += Math.min(4, needTerms.length * 2);
    if (hasAny(head, ['artisan', 'artisans', 'artisanat'])) genericScore += 4;
    genericScore += matchingTerms(head, metier.genericNeedBoosts).length;

    if (businessTerms.length > 0 && needTerms.length > 0 && genericScore >= 7) {
      generic.push({
        aide,
        score: genericScore,
        specific: false,
        adjacent: false,
        reasons: Array.from(new Set([...businessTerms, ...needTerms])).slice(0, 6),
      });
    }
  }

  activity.sort((a, b) => b.score - a.score || a.aide.id - b.aide.id);
  generic.sort((a, b) => b.score - a.score || a.aide.id - b.aide.id);

  const activityDisplayed = activity.slice(0, ARTISAN_PAGE_THRESHOLDS.maxActivityDisplayed);
  // Les pages riches en aides d'activité montrent moins d'aides génériques,
  // afin d'éviter des pages métier trop semblables entre elles.
  const genericLimit =
    activityDisplayed.length >= 11 ? 4 : ARTISAN_PAGE_THRESHOLDS.maxGenericDisplayed;
  const genericDisplayed = generic.slice(0, genericLimit);
  const displayed = [...activityDisplayed, ...genericDisplayed];
  const specificCount = activity.filter((item) => item.specific).length;

  const qualificationReasons: string[] = [];
  if (displayed.length < ARTISAN_PAGE_THRESHOLDS.minDisplayed) {
    qualificationReasons.push(
      `${displayed.length} aides affichables < seuil ${ARTISAN_PAGE_THRESHOLDS.minDisplayed}`,
    );
  }
  if (activity.length < ARTISAN_PAGE_THRESHOLDS.minActivity) {
    qualificationReasons.push(
      `${activity.length} aides liées à l’activité < seuil ${ARTISAN_PAGE_THRESHOLDS.minActivity}`,
    );
  }
  if (specificCount < ARTISAN_PAGE_THRESHOLDS.minSpecific) {
    qualificationReasons.push(
      `${specificCount} signaux métier explicites < seuil ${ARTISAN_PAGE_THRESHOLDS.minSpecific}`,
    );
  }
  if (
    metier.priority === 'extension' &&
    activity.length < ARTISAN_PAGE_THRESHOLDS.minExtensionActivity
  ) {
    qualificationReasons.push(
      `extension : ${activity.length} aides liées à l’activité < seuil ${ARTISAN_PAGE_THRESHOLDS.minExtensionActivity}`,
    );
  }

  return {
    metier,
    activity: activityDisplayed,
    generic: genericDisplayed,
    displayed,
    activityCount: activity.length,
    specificCount,
    genericCount: generic.length,
    qualified: qualificationReasons.length === 0,
    qualificationReasons,
  };
}

export function selectQualifiedMetiers(aides: Aide[]): MetierSelection[] {
  return METIERS.map((metier) => selectAidesForMetier(aides, metier)).filter(
    (selection) => selection.qualified,
  );
}

export function selectAllMetiers(aides: Aide[]): MetierSelection[] {
  return METIERS.map((metier) => selectAidesForMetier(aides, metier));
}

/**
 * Maillage interne pertinent, logique pure.
 *
 * Règle : aucun lien décoratif. Un lien vers une page métier
 * n'apparaît que si la sélection ci-dessus (signaux explicites
 * titre/description/secteur, exclusions comprises) classe l'aide dans
 * l'activité du métier — jamais sur une aide générique entreprise, et
 * jamais vers un métier dont la page n'est pas qualifiée (404 sinon :
 * les appelants passent uniquement les métiers qualifiés).
 */

export interface MetierPertinent {
  metier: MetierDefinition;
  score: number;
  /** Signal métier explicite (terme fort) plutôt que simple terme adjacent. */
  specific: boolean;
}

/**
 * Métiers qualifiés dont l'activité concerne réellement cette aide.
 * Réutilise selectAidesForMetier sur la seule aide, contenu retiré pour
 * rester cohérent avec la sélection des pages métier (colonnes listes
 * du catalogue, sans contenu_markdown) : même verdict des deux côtés.
 */
export function metiersPertinentsPourAide(
  aide: Aide,
  metiersQualifies: MetierDefinition[],
  max = 3,
): MetierPertinent[] {
  const sansContenu: Aide = { ...aide, contenu_markdown: '' };
  const pertinents: MetierPertinent[] = [];
  for (const metier of metiersQualifies) {
    const selection = selectAidesForMetier([sansContenu], metier);
    const item = selection.activity[0];
    if (item) {
      pertinents.push({ metier, score: item.score, specific: item.specific });
    }
  }
  return pertinents
    .sort(
      (a, b) =>
        b.score - a.score || a.metier.label.localeCompare(b.metier.label, 'fr'),
    )
    .slice(0, max);
}

/**
 * Seuil d'aides liées à l'activité d'un métier dans une liste
 * (région/secteur) pour lier la page métier depuis cette liste :
 * en dessous, le lien serait hors sujet pour la plupart des lecteurs.
 */
export const SEUIL_METIER_LISTE = 3;

export interface SyntheseMaillageListe {
  /** Aides ouvertes de la liste fermant sous 90 jours (horizon /echeances). */
  echeancesProches: number;
  /** Métiers qualifiés représentés dans la liste, au seuil et au-delà. */
  metiers: { metier: MetierDefinition; count: number }[];
}

// Même règle que echeanceProche (echeances.ts), dupliquée ici pour
// garder ce module pur et testable sans import runtime croisé.
function fermeBientot(aide: Aide, maintenant: Date): boolean {
  if (aide.statut !== 'ouverte' || !aide.date_limite) return false;
  const limite = new Date(aide.date_limite);
  if (Number.isNaN(limite.getTime())) return false;
  const debutJour = (d: Date) =>
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const jours = Math.round(
    (debutJour(limite) - debutJour(maintenant)) / (24 * 60 * 60 * 1000),
  );
  return jours >= 0 && jours <= 90;
}

export function syntheseMaillageListe(
  aides: Aide[],
  metiersQualifies: MetierDefinition[],
  maintenant: Date,
): SyntheseMaillageListe {
  const echeancesProches = aides.filter((aide) =>
    fermeBientot(aide, maintenant),
  ).length;

  const counts = new Map<string, { metier: MetierDefinition; count: number }>();
  if (metiersQualifies.length > 0) {
    for (const aide of aides) {
      for (const { metier } of metiersPertinentsPourAide(
        aide,
        metiersQualifies,
        metiersQualifies.length,
      )) {
        const entry = counts.get(metier.slug) ?? { metier, count: 0 };
        entry.count += 1;
        counts.set(metier.slug, entry);
      }
    }
  }

  return {
    echeancesProches,
    metiers: [...counts.values()]
      .filter((entry) => entry.count >= SEUIL_METIER_LISTE)
      .sort(
        (a, b) =>
          b.count - a.count ||
          a.metier.label.localeCompare(b.metier.label, 'fr'),
      )
      .slice(0, 3),
  };
}
