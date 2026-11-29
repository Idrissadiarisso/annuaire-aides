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