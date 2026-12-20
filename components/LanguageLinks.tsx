import Link from 'next/link';
import { ARTICLE_LANGUAGES, languageNames, type ArticleLanguage } from '@/lib/languages';

interface Props {
  current: ArticleLanguage;
  paths: Record<ArticleLanguage, string>;
  label: string;
}

export function LanguageLinks({ current, paths, label }: Props) {
  return <nav className="article-languages" aria-label={label}>
    {ARTICLE_LANGUAGES.map(code => (
      <Link key={code} href={paths[code]} lang={code} hrefLang={code} aria-current={code === current ? 'page' : undefined}>
        {languageNames[code]}
      </Link>
    ))}
  </nav>;
}
