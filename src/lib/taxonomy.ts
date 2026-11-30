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