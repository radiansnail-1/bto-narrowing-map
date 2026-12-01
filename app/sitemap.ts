import type { MetadataRoute } from 'next';
import { btoProjects } from '@/data/bto-projects';
import { GUIDES } from '@/data/guides';
import { DATA_CHECKED_DATE } from '@/data/sources';
import { absoluteUrl } from '@/lib/site';
import { projectPath, projectLanguages } from '@/components/TampinesBlissLocation';
import { ARTICLE_BUNDLES, ARTICLE_LANGUAGES, articleLanguages, articlePath } from '@/data/article-bundles';

export default function sitemap(): MetadataRoute.Sitemap {
  const dataDate = new Date(`${DATA_CHECKED_DATE}T00:00:00Z`);
  const editorialDate = new Date('2026-08-29T00:00:00Z');
  const updateDate = new Date('2026-09-07T00:00:00Z');
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: updateDate, changeFrequency: 'weekly', priority: 1 },
    { url: absoluteUrl('/bto-projects'), lastModified: dataDate, changeFrequency: 'weekly', priority: 0.9 },
    { url: absoluteUrl('/guides'), lastModified: new Date('2026-10-19T00:00:00Z'), changeFrequency: 'monthly', priority: 0.7 },
    ...GUIDES.map((guide) => ({ url: absoluteUrl(guide.href), lastModified: 'checkedDate' in guide ? new Date(`${guide.checkedDate}T00:00:00Z`) : editorialDate, changeFrequency: 'monthly' as const, priority: 0.8 })),
    { url: absoluteUrl('/tools/dia-calculator'), lastModified: updateDate, changeFrequency: 'monthly', priority: 0.8 },
    { url: absoluteUrl('/tools/bto-roadmap'), lastModified: new Date('2026-10-18T00:00:00Z'), changeFrequency: 'monthly', priority: 0.8 },
    { url: absoluteUrl('/tools'), lastModified: new Date('2026-10-19T00:00:00Z'), changeFrequency: 'monthly', priority: 0.75 },
    { url: absoluteUrl('/zh'), lastModified: new Date('2026-10-19T00:00:00Z'), changeFrequency: 'monthly', priority: 0.75 },
    { url: absoluteUrl('/faq'), lastModified: updateDate, changeFrequency: 'monthly', priority: 0.7 },
    { url: absoluteUrl('/methodology'), lastModified: dataDate, changeFrequency: 'monthly', priority: 0.7 },
    { url: absoluteUrl('/ai-info'), lastModified: dataDate, changeFrequency: 'monthly', priority: 0.5 },
  ];
  return [
    ...staticRoutes,
    ...ARTICLE_BUNDLES.flatMap(bundle => ARTICLE_LANGUAGES.filter(language => language !== 'en').map(language => ({ url: absoluteUrl(articlePath(bundle.slug, language)), lastModified: new Date(`${bundle.updatedDate}T00:00:00Z`), changeFrequency: 'monthly' as const, priority: 0.7, alternates: { languages: Object.fromEntries(Object.entries(articleLanguages(bundle.slug)).map(([code, path]) => [code, absoluteUrl(path)])) } }))),
    ...ARTICLE_LANGUAGES.filter(language => language !== 'en').map(language => ({ url: absoluteUrl(projectPath(language)), lastModified: new Date('2026-12-01T00:00:00Z'), alternates: { languages: Object.fromEntries(Object.entries(projectLanguages).map(([code, path]) => [code, absoluteUrl(path)])) } })),
    ...btoProjects.map((project) => ({
      url: absoluteUrl(`/bto-projects/${project.id}`),
      lastModified: new Date(`${project.id === 'tampines-bliss' ? '2026-12-01' : project.checkedDate}T00:00:00Z`),
      ...(project.id === 'tampines-bliss' ? { alternates: { languages: Object.fromEntries(Object.entries(projectLanguages).map(([code, path]) => [code, absoluteUrl(path)])) } } : {}),
      changeFrequency: 'weekly' as const,
      priority: project.launchStatus === 'launched' ? 0.8 : 0.65,
    })),
  ];
}
