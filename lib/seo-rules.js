export function blogSearchRobots(searchParams = {}) {
  return searchParams.q ? { index: false, follow: true } : undefined;
}

export function collectionSitemapEntries(slugs, siteUrl) {
  return [...new Set(slugs.filter((slug) => typeof slug === 'string' && slug.trim()))].map((slug) => ({
    url: `${siteUrl}/collection/${slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.8
  }));
}
