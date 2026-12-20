import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { articleBundle, articleLanguages, articlePath, type ArticleBundle, type ArticleCopy, type ArticleLanguage } from '@/data/article-bundles';
import { LanguageLinks } from '@/components/LanguageLinks';
import { homePaths } from '@/lib/languages';
import { absoluteUrl } from '@/lib/site';

export const articleUi = {
  en: { map: 'Map', guides: 'Guides', language: 'Article language', updated: 'Updated', checked: 'Sources checked', next: 'Next reads', notice: 'The map, project pages and linked planning tools are in English. Confirm current project details and eligibility with HDB.', sitemap: 'Sitemap' },
  ms: { map: 'Peta (EN)', guides: 'Panduan', language: 'Bahasa', updated: 'Dikemas kini', checked: 'Sumber disemak', next: 'Bacaan seterusnya', notice: 'Peta, kalkulator dan beberapa halaman lain dalam bahasa Inggeris. Sahkan butiran projek dan kelayakan dengan HDB.', sitemap: 'Peta laman' },
  ta: { map: 'வரைபடம் (EN)', guides: 'வழிகாட்டிகள்', language: 'மொழி', updated: 'புதுப்பித்த நாள்', checked: 'ஆதாரம் சரிபார்த்த நாள்', next: 'மேலும் படிக்க', notice: 'வரைபடம், கணிப்பான்கள், சில பக்கங்கள் ஆங்கிலத்தில் உள்ளன. திட்ட விவரங்களையும் தகுதியையும் HDB-யிடம் உறுதிசெய்யுங்கள்.', sitemap: 'தள வரைபடம்' },
  'zh-Hans': { map: '地图（英文）', guides: '指南', language: '文章语言', updated: '更新日期', checked: '资料核查日期', next: '延伸阅读', notice: '地图、计算器和部分页面为英文。请向建屋发展局（HDB）确认最新项目资料及申请资格。', sitemap: '网站地图' },
};
export function localizedArticleMetadata(bundle: ArticleBundle, language: ArticleLanguage): Metadata {
  const copy = bundle.translations[language], path = articlePath(bundle.slug, language);
  return { title: copy.title, description: copy.description, alternates: { canonical: path, languages: { ...articleLanguages(bundle.slug), 'x-default': articlePath(bundle.slug) } }, openGraph: { title: copy.title, description: copy.description, url: path, type: 'article', publishedTime: bundle.publishedDate, modifiedTime: bundle.updatedDate, locale: language.replace('-', '_') } };
}
export function relatedPath(href: string, language: ArticleLanguage) {
  if (language === 'en') return href;
  if (href === '/guides') return homePaths[language];
  const slug = href.match(/^\/guides\/([a-z0-9-]+)$/)?.[1];
  return slug && articleBundle(slug) ? articlePath(slug, language) : href;
}

export function LocalizedArticle({ bundle, language, relatedProject }: { bundle: ArticleBundle; language: ArticleLanguage; relatedProject?: ArticleCopy['next'][number] }) {
  const c = bundle.translations[language], ui = articleUi[language], path = articlePath(bundle.slug, language);
  const date = (value: string) => new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
  return <>
    <JsonLd value={{ '@context': 'https://schema.org', '@type': 'Article', headline: c.title, description: c.description, inLanguage: language, datePublished: bundle.publishedDate, dateModified: bundle.updatedDate, mainEntityOfPage: absoluteUrl(path), publisher: { '@type': 'Organization', name: 'Where To BTO', url: absoluteUrl('/') } }} />
    <main className="content-main narrow-content" lang={language}>
      <nav className="breadcrumbs" aria-label={ui.guides}><Link href="/">{ui.map}</Link><span>/</span><Link href={relatedPath('/guides', language)}>{ui.guides}</Link><span>/</span><span>{c.category}</span></nav>
      <LanguageLinks current={language} paths={articleLanguages(bundle.slug)} label={ui.language} />
      <article><header className="content-hero"><h1>{c.title}</h1><p>{c.answer}</p><p className="data-line">{ui.updated} <time dateTime={bundle.updatedDate}>{date(bundle.updatedDate)}</time> · {ui.checked} <time dateTime={bundle.checkedDate}>{date(bundle.checkedDate)}</time></p></header>
        <div className="article-body">{c.sections.map(section => <section key={section.heading}><h2>{section.heading}</h2>{section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}{section.sources && <p className="data-line">{section.sources.map((source, index) => <span key={source.href}>{index > 0 && ' · '}<a href={source.href} rel="noreferrer">{source.title} ↗</a></span>)}</p>}</section>)}</div>
        <aside className="content-callout"><h2>{c.callout.title}</h2><p>{c.callout.text}</p><Link className="primary-link" href={relatedPath(c.callout.href, language)}>{c.callout.label}</Link></aside>
        <section className="article-next"><h2>{ui.next}</h2>{relatedProject && <Link href={relatedProject.href}>{relatedProject.title}<span>→</span></Link>}{c.next.map(next => <Link href={relatedPath(next.href, language)} key={next.href}>{next.title}<span>→</span></Link>)}</section>
      </article>
    </main>
  </>;
}
