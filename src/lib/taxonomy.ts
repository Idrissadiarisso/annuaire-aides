export function toCategorySlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function resolveCategoryFromSlug(
  values: string[],
  slug: string
): string | null {
  const normalizedTarget = toCategorySlug(decodeURIComponent(slug));
  for (const val of values) {
    if (toCategorySlug(val) === normalizedTarget) {
      return val;
    }
  }
  return null;
}

const SECTOR_RULES: Array<{ label: string; keywords: string[] }> = [
  {
    label: 'Agriculture, forêt & alimentation',
    keywords: [
      'agricol',
      'agriculture',
      'agroalimentaire',
      'foret',
      'peche',
      'alimentation',
      'foncier',
      'rural',
    ],
  },
  {
    label: 'Transition écologique, eau & énergie',
    keywords: [
      'transition',
      'energie',
      'energetique',
      'environnement',
      'biodiversite',
      'climat',
      'circulaire',
      'eau',
      'dechet',
      'ecolog',
      'durable',
    ],
  },
  {
    label: 'BTP, bâtiment & urbanisme',
    keywords: [
      'btp',
      'batiment',
      'construction',
      'urbanisme',
      'amenagement',
      'logement',
      'habitat',
      'immobilier',
    ],
  },
  {
    label: 'Mobilité, transport & infrastructures',
    keywords: [
      'mobilite',
      'transport',
      'infrastructure',
      'voirie',
      'velo',
      'logistique',
      'maritime',
    ],
  },
  {
    label: 'Numérique, innovation & recherche',
    keywords: [
      'numerique',
      'digital',
      'innovation',
      'recherche',
      'technolog',
      'ia',
      'data',
      'cyber',
      'science',
      'startup',
    ],
  },
  {
    label: 'Économie, commerce & industrie',
    keywords: [
      'commerce',
      'artisanat',
      'economie',
      'industrie',
      'export',
      'entreprise',
      'tourisme',
      'tpe',
      'pme',
    ],
  },
  {
    label: 'Emploi, formation & insertion',
    keywords: [
      'emploi',
      'formation',
      'insertion',
      'apprentissage',
      'competence',
      'metier',
      'travail',
      'reconversion',
    ],
  },
  {
    label: 'Culture, patrimoine & sport',
    keywords: [
      'culture',
      'patrimoine',
      'audiovisuel',
      'medias',
      'arts',
      'sport',
      'loisir',
      'livre',
      'cinema',
      'langue',
    ],
  },
  {
    label: 'Santé, social & solidarité',
    keywords: [
      'sante',
      'social',
      'solidarite',
      'handicap',
      'ess',
      'associat',
      'jeunesse',
      'enfance',
      'famille',
      'seniors',
      'inclusion',
      'proximite',
      'education',
    ],
  },
  {
    label: 'Collectivités & services publics',
    keywords: [
      'collectivite',
      'service public',
      'administration',
      'territoire',
      'commune',
      'securite',
      'citoyen',
      'fonction support',
    ],
  },
];

export function normalizeSector(rawSector?: string | null): string {
  if (!rawSector || !rawSector.trim()) {
    return 'Autres dispositifs';
  }

  const cleaned = rawSector
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  for (const rule of SECTOR_RULES) {
    if (rule.keywords.some((kw) => cleaned.includes(kw))) {
      return rule.label;
    }
  }

  return 'Autres dispositifs';
}

export interface CategoryEditorial {
  intro: string;
  keyPoints: string[];
  faq: Array<{ question: string; answer: string }>;
}

const SECTOR_EDITORIAL: Record<string, CategoryEditorial> = {
  'Agriculture, forêt & alimentation': {
    intro:
      "Les exploitations agricoles, coopératives, filières forestières et acteurs de l'agroalimentaire bénéficient de dispositifs dédiés à la modernisation des équipements, l'installation de jeunes agriculteurs, la transition agroécologique et la valorisation des circuits courts.",
    keyPoints: [
      "Aides PAC, FEADER et plans régionaux d'investissement agricole",
      "Subventions pour la transition agroécologique, l'irrigation et la gestion forestière",
      'Soutien à la transformation agroalimentaire et aux circuits de proximité',
    ],
    faq: [
      {
        question: 'Qui peut bénéficier des aides agricoles et agroalimentaires ?',
        answer:
          'Les exploitants agricoles individuels, GAEC, EARL, coopératives (CUMA), propriétaires forestiers ainsi que les PME de transformation agroalimentaire selon les critères de chaque dispositif.',
      },
      {
        question:
          'Peut-on cumuler une aide régionale avec des fonds européens (FEADER) ?',
        answer:
          "Oui, de nombreux appels à projets régionaux sont cofinancés par le FEADER ou l'État, sous réserve de respecter les plafonds d'aides publiques applicables au projet.",
      },
    ],
  },
  'Transition écologique, eau & énergie': {
    intro:
      "Les dispositifs liés à la transition écologique accompagnent la décarbonation, les économies d'énergie, la préservation de la ressource en eau, l'économie circulaire et la protection de la biodiversité.",
    keyPoints: [
      'Subventions ADEME (Fonds Chaleur, Fonds Économie Circulaire, diagnostics éco-flux)',
      "Aides des Agences de l'Eau pour la réduction des prélèvements et des pollutions",
      'Primes et prêts verts pour la rénovation énergétique et les énergies renouvelables',
    ],
    faq: [
      {
        question:
          'Faut-il réaliser un diagnostic avant de demander une subvention environnementale ?',
        answer:
          'Pour de nombreux dispositifs (ADEME, Bpifrance, régions), un audit énergétique ou un diagnostic préalable est recommandé et souvent lui-même subventionné.',
      },
      {
        question:
          'Quand déposer son dossier de subvention transition écologique ?',
        answer:
          "Impérativement avant le démarrage des travaux ou la signature des devis : la règle de non-commencement d'exécution s'applique à la quasi-totalité des aides publiques.",
      },
    ],
  },
  'BTP, bâtiment & urbanisme': {
    intro:
      "Les acteurs du BTP, de l'aménagement urbain, du logement et de l'immobilier peuvent mobiliser des soutiens publics pour la rénovation lourde, l'adaptation des bâtiments, la revitalisation des centres-bourgs et l'urbanisme durable.",
    keyPoints: [
      'Aides à la rénovation énergétique des bâtiments tertiaires, publics et résidentiels',
      'Soutien aux opérations de revitalisation urbaine, friches et aménagement du territoire',
      "Dispositifs liés à l'accessibilité, au réemploi des matériaux et au bas carbone",
    ],
    faq: [
      {
        question:
          'Les entreprises du BTP peuvent-elles obtenir des aides pour leur propre équipement ?',
        answer:
          "Oui, notamment pour l'acquisition de matériels moins émetteurs, l'équipement en outils numériques ou la formation à la transition écologique et à la sécurité.",
      },
      {
        question:
          'Quels critères sont fréquemment vérifiés pour les projets d’urbanisme ou de bâtiment ?',
        answer:
          "L'implantation géographique, la conformité réglementaire (PLU, accessibilité, performance énergétique) et l'impact mesurable sur le territoire ou l'environnement.",
      },
    ],
  },
  'Mobilité, transport & infrastructures': {
    intro:
      "Les projets de mobilité durable, de logistique, d'infrastructures locales, de cyclabilité et de transport collectif ou fluvial s'appuient sur des financements de l'État, des régions et des opérateurs publics.",
    keyPoints: [
      'Soutien aux mobilités actives, au covoiturage et aux plans de mobilité',
      'Aides au verdissement des flottes professionnelles et à la logistique urbaine',
      'Financement d’infrastructures locales, voiries structurantes et équipements de transport',
    ],
    faq: [
      {
        question:
          'Quels types de structures peuvent demander une aide à la mobilité ?',
        answer:
          'Les entreprises, associations, collectivités territoriales et employeurs mettant en place des solutions de déplacement plus durables pour leurs salariés, usagers ou marchandises.',
      },
      {
        question:
          'Les véhicules ou équipements doivent-ils répondre à des normes précises ?',
        answer:
          "Oui, la majorité des dispositifs exigent des véhicules à faibles ou très faibles émissions ou des équipements conformes aux cahiers des charges de l'organisme financeur.",
      },
    ],
  },
  'Numérique, innovation & recherche': {
    intro:
      "Les entreprises innovantes, startups, laboratoires et organisations engagées dans la transformation numérique, l'intelligence artificielle, la cybersécurité ou la R&D disposent de subventions, avances et programmes d'accompagnement.",
    keyPoints: [
      'Aides à la recherche, au développement et à l’expérimentation technologique',
      'Soutien à la transformation numérique, à la cybersécurité et à l’adoption de l’IA',
      'Accompagnement de l’innovation (Bpifrance, France 2030, régions, pôles de compétitivité)',
    ],
    faq: [
      {
        question:
          'Quelle différence entre une subvention innovation et une avance récupérable ?',
        answer:
          "La subvention est un apport non remboursable (souvent pour des études ou projets collaboratifs), tandis que l'avance récupérable est remboursée selon des modalités prévues en cas de succès commercial.",
      },
      {
        question:
          'Faut-il justifier d’un caractère innovant pour ces dispositifs ?',
        answer:
          'Pour les aides à la R&D ou à l’innovation, oui : le projet doit présenter une nouveauté technique, d’usage, organisationnelle ou de procédé clairement décrite.',
      },
    ],
  },
  'Économie, commerce & industrie': {
    intro:
      "Les TPE, PME, artisans, commerçants, acteurs industriels et professionnels du tourisme peuvent trouver ici des aides à l'investissement, au développement commercial, à l'export et à la structuration de leur activité.",
    keyPoints: [
      'Aides à l’investissement matériel, à la modernisation et à la transmission d’entreprise',
      'Soutien au commerce de proximité, à l’artisanat et au développement touristique',
      'Appui à l’exportation, à la prospection internationale et à la compétitivité',
    ],
    faq: [
      {
        question:
          'Les commerces et artisans peuvent-ils accéder aux aides régionales ?',
        answer:
          "Oui, de nombreuses régions et intercommunalités proposent des chèques ou subventions pour la modernisation des points de vente, la sécurité ou la transition numérique.",
      },
      {
        question:
          'Les entreprises récentes sont-elles éligibles aux aides économiques ?',
        answer:
          'Certains dispositifs exigent un minimum d’ancienneté ou un bilan clos, tandis que d’autres ciblent spécifiquement la création, l’amorçage ou les jeunes entreprises.',
      },
    ],
  },
  'Emploi, formation & insertion': {
    intro:
      "Retrouvez les dispositifs dédiés au recrutement, à l'apprentissage, à la montée en compétences, à la reconversion professionnelle et à l'insertion durable des publics éloignés de l'emploi.",
    keyPoints: [
      'Aides à l’embauche, à l’alternance et à l’accompagnement des parcours professionnels',
      'Financements de la formation continue, des compétences et de la reconversion',
      'Dispositifs d’insertion par l’activité économique (IAE) et d’inclusion professionnelle',
    ],
    faq: [
      {
        question:
          'Qui peut bénéficier des aides à la formation et à l’emploi ?',
        answer:
          'Les employeurs (entreprises, associations, structures d’insertion), les organismes de formation ainsi que les demandeurs d’emploi ou salariés selon le programme.',
      },
      {
        question:
          'Les aides à l’embauche sont-elles soumises à des conditions de contrat ?',
        answer:
          "Oui, elles dépendent souvent du type de contrat (CDI, CDD d'une durée minimale, contrat d'apprentissage ou de professionnalisation) et du profil du salarié recruté.",
      },
    ],
  },
  'Culture, patrimoine & sport': {
    intro:
      "Les créateurs, associations culturelles ou sportives, compagnies, médias, lieux de diffusion et porteurs de projets patrimoniaux bénéficient de soutiens à la création, à la diffusion, aux équipements et aux événements.",
    keyPoints: [
      'Aides à la création artistique, à la production, à la diffusion et aux festivals',
      'Soutien à la préservation, à la valorisation et à la restauration du patrimoine',
      'Financements pour les clubs, équipements sportifs, pratiques amateurs et manifestations',
    ],
    faq: [
      {
        question:
          'Quels acteurs peuvent demander une aide dans la culture ou le sport ?',
        answer:
          'Les associations loi 1901, compagnies, sociétés de production, équipements culturels ou sportifs et collectivités portant des projets d’intérêt général ou de territoire.',
      },
      {
        question:
          'Les aides culturelles ou sportives couvrent-elles le fonctionnement ?',
        answer:
          'Certains dispositifs soutiennent le fonctionnement global ou l’emploi associatif, tandis que d’autres ciblent un projet précis, un événement ou un investissement.',
      },
    ],
  },
  'Santé, social & solidarité': {
    intro:
      "Ce secteur regroupe les dispositifs en faveur de la santé, de la prévention, de l'action sociale, de l'économie sociale et solidaire (ESS), de la vie associative, de la jeunesse, du handicap et du lien social.",
    keyPoints: [
      'Soutien aux associations, structures de l’ESS et initiatives d’utilité sociale',
      'Aides liées à la santé, au médico-social, au handicap, à la jeunesse et aux familles',
      'Financements de projets de solidarité, de cohésion sociale et d’accès aux droits',
    ],
    faq: [
      {
        question:
          'Les associations sont-elles éligibles aux aides de ce secteur ?',
        answer:
          "Oui, les associations et structures de l'ESS sont parmi les principaux bénéficiaires des aides sociales, solidaires, éducatives et de proximité, sous réserve d'un projet structuré.",
      },
      {
        question:
          'Quels documents sont généralement demandés pour une subvention associative ?',
        answer:
          'Les statuts à jour, la composition du bureau, le récépissé de déclaration, le budget prévisionnel du projet et, selon le montant, les derniers comptes approuvés ou le rapport d’activité.',
      },
    ],
  },
  'Collectivités & services publics': {
    intro:
      "Les communes, intercommunalités, départements, régions et établissements publics disposent de dotations, fonds de concours et subventions pour équiper les territoires, moderniser les services publics et conduire des projets locaux.",
    keyPoints: [
      'Dotations et soutiens aux investissements locaux des communes et intercommunalités',
      'Financements pour la modernisation des services publics, la sécurité et la vie locale',
      'Appui aux projets d’aménagement, d’équipement et de transition des territoires',
    ],
    faq: [
      {
        question:
          'Quelles collectivités peuvent solliciter ces dispositifs ?',
        answer:
          'Selon chaque programme : communes, EPCI (communautés de communes, d’agglomération, métropoles), syndicats mixtes, départements ou établissements publics locaux.',
      },
      {
        question:
          'Un plan de financement prévisionnel est-il exigé pour les collectivités ?',
        answer:
          "Oui, l'organisme financeur demande généralement le coût prévisionnel global, le plan de financement détaillant les cofinanceurs potentiels et la délibération ou l'engagement du maître d'ouvrage.",
      },
    ],
  },
};

export function getSectorEditorial(sectorLabel: string): CategoryEditorial {
  return (
    SECTOR_EDITORIAL[sectorLabel] || {
      intro: `Retrouvez sur Radar Aides l'ensemble des subventions, prêts bonifiés, appels à projets et dispositifs d'accompagnement mobilisables dans le secteur « ${sectorLabel} ».`,
      keyPoints: [
        "Subventions directes à l'investissement et au fonctionnement",
        'Avances remboursables, prêts à taux bonifié et garanties publiques',
        'Dispositifs nationaux (État, Bpifrance, ADEME) et aides régionales',
      ],
      faq: [
        {
          question: `Comment obtenir une aide dans le secteur ${sectorLabel} ?`,
          answer:
            "Vérifiez d'abord votre éligibilité (statut juridique, localisation, taille de structure), préparez un budget prévisionnel détaillé et déposez votre demande auprès de l'organisme instructeur avant tout engagement financier.",
        },
        {
          question:
            "Combien de temps prend l'instruction d'un dossier de subvention ?",
          answer:
            'Selon le guichet (région, État, fonds européens), le délai moyen d’instruction varie entre 4 semaines et 4 mois après réception d’un dossier complet.',
        },
      ],
    }
  );
}

const OFFICIAL_REGIONS: Array<{ label: string; keywords: string[] }> = [
  { label: 'Auvergne-Rhône-Alpes', keywords: ['auvergne', 'rhone-alpes'] },
  { label: 'Bourgogne-Franche-Comté', keywords: ['bourgogne', 'franche-comte'] },
  { label: 'Bretagne', keywords: ['bretagne'] },
  { label: 'Centre-Val de Loire', keywords: ['centre-val de loire', 'centre'] },
  { label: 'Corse', keywords: ['corse'] },
  {
    label: 'Grand Est',
    keywords: ['grand est', 'alsace', 'lorraine', 'champagne-ardenne'],
  },
  {
    label: 'Hauts-de-France',
    keywords: ['hauts-de-france', 'nord-pas-de-calais', 'picardie'],
  },
  { label: 'Île-de-France', keywords: ['ile-de-france'] },
  { label: 'Normandie', keywords: ['normandie'] },
  {
    label: 'Nouvelle-Aquitaine',
    keywords: ['nouvelle-aquitaine', 'aquitaine', 'limousin', 'poitou-charentes'],
  },
  {
    label: 'Occitanie',
    keywords: ['occitanie', 'midi-pyrenees', 'languedoc-roussillon'],
  },
  { label: 'Pays de la Loire', keywords: ['pays de la loire'] },
  {
    label: "Provence-Alpes-Côte d'Azur",
    keywords: ["provence-alpes-cote d'azur", 'paca'],
  },
  { label: 'Guadeloupe', keywords: ['guadeloupe'] },
  { label: 'Martinique', keywords: ['martinique'] },
  { label: 'Guyane', keywords: ['guyane'] },
  { label: 'La Réunion', keywords: ['reunion'] },
  { label: 'Mayotte', keywords: ['mayotte'] },
];

export function normalizeRegion(rawRegion?: string | null): string {
  if (!rawRegion || !rawRegion.trim()) {
    return 'France entière';
  }

  const cleaned = rawRegion
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (
    cleaned.includes('france entiere') ||
    cleaned.includes('national') ||
    cleaned.includes('toute la france')
  ) {
    return 'France entière';
  }

  const matched = OFFICIAL_REGIONS.filter((r) =>
    r.keywords.some((kw) => cleaned.includes(kw))
  );

  // Zones composites ou hydrographiques (« Rhône-Méditerranée et Corse »,
  // « Outre-Mer et Corse », bassins, massifs) : ce ne sont pas des aides
  // d'une seule région officielle. Les classer en Multi-régions évite
  // d'émettre au sitemap une page région (ex. /region/corse) sans aide
  // réellement corse derrière.
  if (
    /\b(bassin|massif|rhone-mediterranee|loire-bretagne|adour-garonne|artois-picardie)\b/.test(cleaned) ||
    (cleaned.includes('outre-mer') && matched.length > 0)
  ) {
    return 'Multi-régions';
  }

  if (matched.length === 1) {
    return matched[0].label;
  }

  if (matched.length > 1) {
    return 'Multi-régions';
  }

  if (cleaned.includes('outre-mer') || cleaned.includes('dom-tom')) {
    return 'Outre-mer';
  }

  return 'France entière';
}

/**
 * Alias d'anciens slugs région/secteur explicitement autorisés en redirection 308.
 * Tout slug absent de ces tables (et ne correspondant à aucune catégorie
 * existante) doit produire un vrai 404 : aucun repli générique vers
 * « France entière » ou « Autres dispositifs ».
 */
export const REGION_SLUG_ALIASES: Record<string, string> = {
  paca: "Provence-Alpes-Côte d'Azur",
  'provence-alpes-cote-azur': "Provence-Alpes-Côte d'Azur",
  'nord-pas-de-calais': 'Hauts-de-France',
  picardie: 'Hauts-de-France',
  alsace: 'Grand Est',
  lorraine: 'Grand Est',
  'champagne-ardenne': 'Grand Est',
  aquitaine: 'Nouvelle-Aquitaine',
  limousin: 'Nouvelle-Aquitaine',
  'poitou-charentes': 'Nouvelle-Aquitaine',
  'midi-pyrenees': 'Occitanie',
  'languedoc-roussillon': 'Occitanie',
  auvergne: 'Auvergne-Rhône-Alpes',
  'rhone-alpes': 'Auvergne-Rhône-Alpes',
  bourgogne: 'Bourgogne-Franche-Comté',
  'franche-comte': 'Bourgogne-Franche-Comté',
  centre: 'Centre-Val de Loire',
  reunion: 'La Réunion',
  'dom-tom': 'Outre-mer',
  national: 'France entière',
};

export const SECTOR_SLUG_ALIASES: Record<string, string> = {
  agriculture: 'Agriculture, forêt & alimentation',
  agroalimentaire: 'Agriculture, forêt & alimentation',
  foret: 'Agriculture, forêt & alimentation',
  alimentation: 'Agriculture, forêt & alimentation',
  environnement: 'Transition écologique, eau & énergie',
  energie: 'Transition écologique, eau & énergie',
  'transition-ecologique': 'Transition écologique, eau & énergie',
  eau: 'Transition écologique, eau & énergie',
  btp: 'BTP, bâtiment & urbanisme',
  batiment: 'BTP, bâtiment & urbanisme',
  urbanisme: 'BTP, bâtiment & urbanisme',
  logement: 'BTP, bâtiment & urbanisme',
  mobilite: 'Mobilité, transport & infrastructures',
  transport: 'Mobilité, transport & infrastructures',
  infrastructures: 'Mobilité, transport & infrastructures',
  numerique: 'Numérique, innovation & recherche',
  digital: 'Numérique, innovation & recherche',
  innovation: 'Numérique, innovation & recherche',
  recherche: 'Numérique, innovation & recherche',
  economie: 'Économie, commerce & industrie',
  commerce: 'Économie, commerce & industrie',
  industrie: 'Économie, commerce & industrie',
  artisanat: 'Économie, commerce & industrie',
  tourisme: 'Économie, commerce & industrie',
  emploi: 'Emploi, formation & insertion',
  formation: 'Emploi, formation & insertion',
  insertion: 'Emploi, formation & insertion',
  apprentissage: 'Emploi, formation & insertion',
  culture: 'Culture, patrimoine & sport',
  patrimoine: 'Culture, patrimoine & sport',
  sport: 'Culture, patrimoine & sport',
  sante: 'Santé, social & solidarité',
  social: 'Santé, social & solidarité',
  solidarite: 'Santé, social & solidarité',
  ess: 'Santé, social & solidarité',
  collectivites: 'Collectivités & services publics',
  'services-publics': 'Collectivités & services publics',
};

export function resolveRegionAlias(slug: string): string | null {
  return REGION_SLUG_ALIASES[toCategorySlug(decodeURIComponent(slug))] ?? null;
}

export function resolveSectorAlias(slug: string): string | null {
  return SECTOR_SLUG_ALIASES[toCategorySlug(decodeURIComponent(slug))] ?? null;
}


/**
 * Catégories canoniques fermées. Une page /region/<slug> ou
 * /secteur/<slug> ne doit exister que pour ces libellés : tout slug
 * composite issu des champs libres de la source reste un vrai 404 et
 * n'est jamais émis au sitemap. La résolution canonique ne dépend pas
 * des données : /region/corse répond (page territoire, éventuellement
 * sans aide) même si aucune aide corse n'est encore répertoriée.
 */
export const CANONICAL_SECTORS: string[] = [
  ...SECTOR_RULES.map((rule) => rule.label),
  'Autres dispositifs',
];

export const CANONICAL_REGIONS: string[] = [
  ...OFFICIAL_REGIONS.map((region) => region.label),
  'France entière',
  'Multi-régions',
  'Outre-mer',
];

export function resolveCanonicalRegion(slug: string): string | null {
  return resolveCategoryFromSlug(CANONICAL_REGIONS, slug);
}

export function resolveCanonicalSector(slug: string): string | null {
  return resolveCategoryFromSlug(CANONICAL_SECTORS, slug);
}

/**
 * Garde-fous anti-404 (correction Search Console du 2026-12-21).
 *
 * Causes traitées :
 * - le sitemap émettait des URL sans page valide derrière (fiche
 *   méthanisation, /region/corse) parce que sitemap et pages ne
 *   partageaient pas la même définition d'URL routable ;
 * - des liens internes parasites à la racine (https://www.radaraides.fr/&
 *   et https://www.radaraides.fr/$) découverts par Google depuis des
 *   fiches : aucun lien ne doit être généré avec un slug vide ou un
 *   caractère parasite.
 *
 * Les anciennes URL /secteur/<slug composite> et /region/<slug non
 * standard> déjà connues de Google restent volontairement en vrai 404 :
 * aucune redirection massive.
 */

const AIDE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidAideSlug(slug?: string | null): slug is string {
  return typeof slug === 'string' && AIDE_SLUG_PATTERN.test(slug);
}

export interface SitemapAideRow {
  slug?: string | null;
  region?: string | null;
  secteur?: string | null;
  statut?: string | null;
  created_at?: string | null;
}

function estDisponible(row: SitemapAideRow): boolean {
  return row.statut !== 'introuvable' && row.statut !== 'cloturee';
}

export interface SitemapPaths {
  aidePaths: Array<{ path: string; lastModified?: Date }>;
  regionPaths: string[];
  secteurPaths: string[];
}

/**
 * Chemins du sitemap dérivés des mêmes règles que les pages :
 * - fiches disponibles uniquement, slug valide, dédoublonnées ;
 * - régions/secteurs canoniques uniquement (jamais de slug composite
 *   issu des champs libres), et seulement si au moins une aide
 *   disponible alimente réellement la page.
 */
export function buildSitemapPaths(rows: SitemapAideRow[]): SitemapPaths {
  const disponibles = rows.filter(
    (row) => estDisponible(row) && isValidAideSlug(row.slug),
  );

  const aideBySlug = new Map<string, { path: string; lastModified?: Date }>();
  for (const row of disponibles) {
    if (!isValidAideSlug(row.slug) || aideBySlug.has(row.slug)) continue;
    aideBySlug.set(row.slug, {
      path: `/aide/${row.slug}`,
      ...(row.created_at ? { lastModified: new Date(row.created_at) } : {}),
    });
  }

  const regions = new Set<string>();
  const secteurs = new Set<string>();
  for (const row of disponibles) {
    const region = normalizeRegion(row.region);
    if (CANONICAL_REGIONS.includes(region)) regions.add(region);
    const secteur = normalizeSector(row.secteur);
    if (CANONICAL_SECTORS.includes(secteur)) secteurs.add(secteur);
  }

  return {
    aidePaths: Array.from(aideBySlug.values()),
    regionPaths: Array.from(regions)
      .sort()
      .map((region) => `/region/${toCategorySlug(region)}`),
    secteurPaths: Array.from(secteurs)
      .sort()
      .map((secteur) => `/secteur/${toCategorySlug(secteur)}`),
  };
}

/** Lien interne vers une fiche : jamais de slug vide ou parasite. */
export function buildAideHref(slug?: string | null): string {
  return isValidAideSlug(slug) ? `/aide/${slug}` : '/';
}

const INTERNAL_PATH_PATTERN =
  /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*(?:\?[a-z0-9\-._~!$'()*+,;=:@%/?]*)?(?:#[a-z0-9\-._~!$'()*+,;=:@%/?]*)?$/i;

/**
 * Assainit un href issu des données (markdown des fiches, lien officiel).
 * Renvoie null pour tout ce qui ne doit pas devenir un lien : slug vide,
 * caractère parasite seul à la racine (/&, /$), schéma dangereux
 * (javascript:, data:), URL protocol-relative, espaces.
 */
export function sanitizeHref(href?: string | null): string | null {
  if (!href || typeof href !== 'string') return null;
  const trimmed = href.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;

  if (/^https?:\/\/[^\s]+$/i.test(trimmed)) return trimmed;
  if (/^(mailto|tel):[^\s]+$/i.test(trimmed)) return trimmed;
  if (trimmed === '/') return '/';
  if (INTERNAL_PATH_PATTERN.test(trimmed)) return trimmed;
  return null;
}

/** Lien officiel externe : http(s) uniquement. */
export function sanitizeExternalHref(href?: string | null): string | null {
  const clean = sanitizeHref(href);
  return clean && /^https?:\/\//i.test(clean) ? clean : null;
}

/**
 * Nettoyage fiches mortes (2026-12-25). État vérifié en base
 * (nadbtgexgbezeetkwluz, lecture seule) : 864 fiches, 831 ouvertes,
 * 28 à venir, 5 introuvables, 0 clôturée, aucun statut null, slugs
 * tous valides et uniques. Les mortes restent accessibles par lien
 * direct (bandeau + noindex) mais ne doivent apparaître nulle part
 * ailleurs : listes, compteur, sitemap, recherche, aides similaires,
 * artisans, échéances, dossier.
 */

export interface StatutSlugRow {
  slug?: string | null;
  statut?: string | null;
}

/**
 * Exclut les fiches mortes d'une liste de résultats, y compris quand
 * la source ne renvoie pas la colonne statut. La RPC search_aides
 * renvoie SETOF aides, donc statut est présent (vérifié en base le
 * 2026-12-25) et le premier filtre suffit aujourd'hui ; le catalogue
 * sert de filet si la RPC change un jour : une fiche morte connue du
 * catalogue est exclue même si son statut est absent du résultat.
 * Catalogue vide (erreur de chargement) : aucun slug exclu par ce
 * filet, le filtre sur statut continue de s'appliquer seul.
 */
export function exclureFichesMortes<T extends StatutSlugRow>(
  resultats: T[],
  catalogue: StatutSlugRow[],
): T[] {
  const slugsMorts = new Set(
    catalogue
      .filter((row) => !estDisponible(row) && isValidAideSlug(row.slug))
      .map((row) => row.slug as string),
  );
  return resultats.filter(
    (row) =>
      estDisponible(row) &&
      !(isValidAideSlug(row.slug) && slugsMorts.has(row.slug)),
  );
}

/**
 * Une page catégorie canonique sans aucune aide disponible derrière
 * (ex. /region/corse et /region/outre-mer, 0 aide au 2026-12-25)
 * reste accessible mais passe en noindex, follow : page vide
 * indexable = signal de qualité faible, et elle est déjà hors
 * sitemap. Dès qu'une aide disponible alimente la catégorie, elle
 * redevient indexable automatiquement. Garde-fou : si le catalogue
 * n'a pas pu être chargé (vide), on ne noindexe rien, une panne de
 * lecture ne doit pas désindexer les pages utiles.
 */
export function categorieVideADeindexer(
  nbAidesDisponibles: number,
  tailleCatalogue: number,
): boolean {
  return tailleCatalogue > 0 && nbAidesDisponibles === 0;
}
