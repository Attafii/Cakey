// Public canonical origin; private gift routes define separate noindex metadata.
const productionOrigin = 'https://cakey.attafii.dev';
export const siteUrl = (() => {
  try {
    const configured = process.env.NEXT_PUBLIC_SITE_URL;
    if (!configured) return productionOrigin;
    const url = new URL(configured);
    // Indexable production metadata always uses HTTPS.
    if (url.protocol === 'https:' && !url.username && !url.password) return url.origin;
    return productionOrigin;
  } catch {
    return productionOrigin;
  }
})();
