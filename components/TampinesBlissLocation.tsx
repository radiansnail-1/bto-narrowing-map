import type { Metadata } from 'next';
import Link from 'next/link';
import raw from '@/data/project-bundles/tampines-bliss.json';
import { ARTICLE_LANGUAGES, validateArticleBundle, type ArticleLanguage } from '@/data/article-bundles';
import { articleUi } from '@/components/LocalizedArticle';
import { JsonLd } from '@/components/JsonLd';
import { absoluteUrl } from '@/lib/site';

validateArticleBundle(raw);
export const tampinesBliss = raw;
export const projectPath = (language: ArticleLanguage) => `${language === 'en' ? '' : `/${language}`}/bto-projects/tampines-bliss`;
export const projectLanguages = Object.fromEntries(ARTICLE_LANGUAGES.map(language => [language, projectPath(language)]));
export function projectLocationMetadata(language: ArticleLanguage): Metadata {
  const copy = tampinesBliss.translations[language];
  return { title: copy.title, description: copy.description, alternates: { canonical: projectPath(language), languages: { ...projectLanguages, 'x-default': projectPath('en') } }, openGraph: { title: copy.title, description: copy.description, url: projectPath(language), type: 'article' } };
}
export function TampinesBlissDetails({ language }: { language: ArticleLanguage }) {
  const c = tampinesBliss.translations[language], ui = articleUi[language];
  return <section lang={language} aria-label={c.category}>
    <nav className="article-languages" aria-label={ui.language}>{ARTICLE_LANGUAGES.map(code => <Link key={code} href={projectPath(code)} hrefLang={code} lang={code} aria-current={code === language ? 'page' : undefined}>{({ en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', 'zh-Hans': '简体中文' })[code]}</Link>)}</nav>
    {language === 'en' && <p>{c.answer}</p>}
    <p className="data-line">{ui.updated} <time dateTime="2026-12-01">2026-12-01</time> · {ui.checked} <time dateTime="2026-12-01">2026-12-01</time></p>
    <div className="article-body">{c.sections.map(section => <section key={section.heading}><h2>{section.heading}</h2>{section.paragraphs.map(p => <p key={p}>{p}</p>)}{'sources' in section && section.sources?.map(source => <p className="data-line" key={source.href}><a href={source.href} rel="noreferrer">{source.title} ↗</a></p>)}</section>)}</div>
    <aside className="content-callout"><h2>{c.callout.title}</h2><p>{c.callout.text}</p><Link className="primary-link" href="/">{c.callout.label}</Link></aside>
  </section>;
}
export function TranslatedTampinesBliss({ language }: { language: ArticleLanguage }) {
  const c = tampinesBliss.translations[language];
  return <><JsonLd value={{ '@context': 'https://schema.org', '@type': 'WebPage', name: c.title, description: c.description, inLanguage: language, url: absoluteUrl(projectPath(language)), dateModified: '2026-12-01', isPartOf: { '@type': 'WebSite', name: 'Where To BTO', url: absoluteUrl('/') } }} /><main className="content-main narrow-content" lang={language}><article><header className="content-hero"><h1>{c.title}</h1><p>{c.answer}</p></header><TampinesBlissDetails language={language} /></article></main></>;
}
