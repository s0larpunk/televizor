import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://televizor.click';
  const locales = ['en', 'ru', 'fa', 'pt'];

  const publicRoutes: {
    path: string;
    priority: number;
    changeFrequency: 'weekly' | 'monthly';
  }[] = [
    { path: '', priority: 1.0, changeFrequency: 'weekly' },
    { path: '/how-to', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/subscription', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/contact', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/privacy', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/terms', priority: 0.8, changeFrequency: 'monthly' },
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const route of publicRoutes) {
    for (const locale of locales) {
      entries.push({
        url: `${baseUrl}/${locale}${route.path}`,
        lastModified: new Date(),
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        alternates: {
          languages: Object.fromEntries(
            [...locales, 'x-default'].map((l) => [l, `${baseUrl}/${l === 'x-default' ? 'en' : l}${route.path}`])
          ),
        },
      });
    }
  }

  return entries;
}
