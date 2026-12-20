import Link from 'next/link';
import { ARTICLE_BUNDLES, articlePath, type ArticleLanguage } from '@/data/article-bundles';
import { articleUi } from '@/components/LocalizedArticle';
import { projectPath, tampinesBliss } from '@/components/TampinesBlissLocation';

export function GuideDirectory({ language }: { language: ArticleLanguage }) {
  return <section className="article-next">
    <h2>{articleUi[language].guides}</h2>
    <Link href={projectPath(language)}>{tampinesBliss.translations[language].title}<span>→</span></Link>
    {ARTICLE_BUNDLES.map(bundle => (
      <Link key={bundle.slug} href={articlePath(bundle.slug, language)}>
        {bundle.translations[language].title}<span>→</span>
      </Link>
    ))}
  </section>;
}
