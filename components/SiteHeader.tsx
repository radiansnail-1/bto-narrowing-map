import Link from 'next/link';
import { homePaths } from '@/lib/languages';

const navigation = [
  { href: '/', label: 'Map' },
  { href: '/bto-projects', label: 'Projects' },
  { href: '/guides', label: 'Guides' },
  { href: '/tools', label: 'Calculators' },
  { href: '/faq', label: 'FAQ' },
  { href: '/methodology', label: 'Methodology' },
] as const;

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="site-wordmark" href="/" aria-label="Where To BTO home">
          <span>Where</span> To BTO
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          {navigation.map((item) => <Link href={item.href} key={item.href}>{item.label}</Link>)}
        </nav>
        <div className="site-language-links">
          <Link href={homePaths['zh-Hans']} lang="zh-Hans">中文</Link>
          <Link href={homePaths.ms} lang="ms">Melayu</Link>
          <Link href={homePaths.ta} lang="ta">தமிழ்</Link>
        </div>
      </div>
    </header>
  );
}
