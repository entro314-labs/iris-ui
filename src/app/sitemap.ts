import type { MetadataRoute } from 'next'

import { items } from '@/site/catalog'
import { baseUrl } from '@/site/urls'

/**
 * Every page of the site: the landing page, the catalogue, the brand book and each component's
 * page.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  return [
    { url: baseUrl, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/components`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/brand`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    ...items.map((item) => ({
      url: `${baseUrl}/components/${item.name}`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: item.meta.status ? 0.8 : 0.7,
    })),
  ]
}
