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
    keywords: ['agricol', 'agriculture', 'agroalimentaire', 'foret', 'peche', 'alimentation', 'foncier'],
  },
  {
    label: 'BTP, bâtiment & urbanisme',
    keywords: ['btp', 'batiment', 'construction', 'urbanisme', 'amenagement'],
  },
  {
    label: 'Transition écologique & énergie',
    keywords: ['transition', 'energie', 'energetique', 'environnement', 'biodiversite', 'climat', 'circulaire'],
  },
  {
    label: 'Culture, patrimoine & tourisme',
    keywords: ['culture', 'patrimoine', 'tourisme', 'audiovisuel', 'medias', 'arts'],
  },
  {
    label: 'Économie, commerce & emploi',
    keywords: ['commerce', 'artisanat', 'economie', 'emploi', 'formation', 'industrie', 'export'],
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

  return rawSector.trim();
}