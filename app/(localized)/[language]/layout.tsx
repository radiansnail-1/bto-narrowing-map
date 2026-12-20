import { notFound } from 'next/navigation';
import { ARTICLE_LANGUAGES, isArticleLanguage } from '@/data/article-bundles';
import { LocalizedShell, localizedMetadata } from '@/components/LocalizedShell';

export const metadata = localizedMetadata;
export const dynamicParams = false;
export function generateStaticParams() { return ARTICLE_LANGUAGES.filter(language => language !== 'en').map(language => ({ language })); }
export default async function LocalizedLayout({ children, params }: { children: React.ReactNode; params: Promise<{ language: string }> }) {
  const { language } = await params;
  if (!isArticleLanguage(language) || language === 'en') notFound();
  return <LocalizedShell language={language}>{children}</LocalizedShell>;
}
