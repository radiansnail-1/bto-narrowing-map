import type { Metadata } from 'next';
import Link from 'next/link';
import { homePaths, type ArticleLanguage } from '@/lib/languages';
import { Analytics } from '@vercel/analytics/next';
import { WebsiteReferrals } from '@/components/WebsiteReferrals';
import { hankenGrotesk } from '@/app/fonts';
import { articleUi } from '@/components/LocalizedArticle';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import '@/app/globals.css';

export const localizedMetadata: Metadata = { metadataBase: SITE_URL, title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` }, robots: { index: true, follow: true } };

export function LocalizedShell({ children, language }: { children: React.ReactNode; language: ArticleLanguage }) {
  const ui = articleUi[language];
  return <html lang={language} className={hankenGrotesk.variable}><body className={hankenGrotesk.className}>
    <div className="content-shell"><header className="site-header"><div className="site-header-inner"><Link className="site-wordmark" href="/"><span>Where</span> To BTO</Link><nav className="site-nav" aria-label={ui.guides}><Link href="/">{ui.map}</Link><Link href={homePaths[language]}>{ui.guides}</Link></nav></div></header>
      {children}
      <footer className="content-footer"><div><strong>Where To BTO</strong><p>{ui.notice}</p></div><Link href="/sitemap.xml">{ui.sitemap}</Link></footer>
    </div><Analytics /><WebsiteReferrals />
  </body></html>;
}
