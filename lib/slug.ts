const MAX_SLUG_LENGTH = 48;

export function slugifyText(value: string, fallback = 'cakey') {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, MAX_SLUG_LENGTH);

  return slug || fallback;
}

export function buildSlugSeed(cakeName: string, occasion: string) {
  return slugifyText(cakeName.trim() || occasion.trim(), 'cakey');
}

export function buildShareSlugPreview(cakeName: string, occasion: string, customSlug?: string | null) {
  return slugifyText(customSlug?.trim() || cakeName.trim() || occasion.trim(), 'cakey');
}