import type { Metadata } from 'next';
import Link from 'next/link';
import { GuideDirectory } from '@/components/GuideDirectory';
import { LanguageLinks } from '@/components/LanguageLinks';
import { articleUi } from '@/components/LocalizedArticle';
import { homeAlternates, homePaths } from '@/lib/languages';

const hdbProcess = 'https://www.hdb.gov.sg/buying-a-flat/bto-sbf-and-open-booking-of-flats/process-for-buying-a-new-flat';
const hdbModes = 'https://www.hdb.gov.sg/buying-a-flat/bto-sbf-and-open-booking-of-flats/process-for-buying-a-new-flat/modes-of-sales';

interface LandingCopy {
  title: string;
  description: string;
  openGraphTitle?: string;
  openGraphDescription?: string;
  eyebrow?: string;
  heading?: string;
  intro?: string;
  note?: string;
  languageLabel?: string;
  map: string;
  tools: string;
  secondaryHref?: string;
  locale: string;
  criteriaSection?: {
    heading: string;
    items: Array<{ heading: string; text: string }>;
  };
  unknownsSection?: {
    heading: string;
    text: string;
  };
  toolLinksSection?: {
    heading: string;
    items: Array<{ href: string; label: string; description: string }>;
  };
  sourcesSection?: {
    heading: string;
    text: string;
    items: Array<{ agency: string; description: string; href: string; linkText: string }>;
  };
  callout?: {
    heading: string;
    text: string;
    href: string;
    linkText: string;
  };
}

const introductions: Record<'zh-Hans' | 'ms' | 'ta', LandingCopy> = {
  'zh-Hans': {
    title: '新加坡 BTO 地图与项目筛选工具',
    description: '用 Where To BTO 按通勤、预算、附近设施和预计等待时间筛选新加坡 BTO 项目。未公布的数据会标记为未知。',
    openGraphTitle: '新加坡 BTO 地图与项目筛选工具 | Where To BTO',
    openGraphDescription: '按通勤、预算、附近设施和预计等待时间筛选新加坡 BTO 项目。',
    eyebrow: 'Where To BTO · 新加坡组屋项目筛选工具',
    heading: '按家庭实际需求比较新加坡 BTO 项目',
    intro: 'Where To BTO 是一款独立的网页工具，帮助你根据通勤、预算、附近设施和预计等待时间缩小项目范围。项目资料以 HDB 已公布的信息为准；这不是 HDB 官方服务。',
    languageLabel: '语言',
    map: '打开英文互动地图',
    tools: '浏览英文项目目录',
    secondaryHref: '/bto-projects',
    locale: 'zh_CN',
    criteriaSection: {
      heading: '四项筛选条件',
      items: [
        { heading: '通勤', text: '可按所选工作地点筛看项目的大致直线距离。地图筛选不是公共交通路线，也不代表实际通勤时间。' },
        { heading: '预算', text: '可依据已公布的项目价格范围作初步筛选。价格与贷款资格、补助或家庭可负担金额并不相同；请用 HDB 的正式评估和自己的财务资料确认。' },
        { heading: '附近设施', text: '可查看记录在项目资料中的 MRT、餐饮与购物、医疗、学校及公园休闲设施。资料是有限的周边参考，并非完整目录；地图中的距离为近似直线距离。' },
        { heading: '预计等待时间', text: '可按 HDB 已公布的预计等待时间筛选。预计时间不是交屋保证，实际进度应以 HDB 对具体项目的最新信息为准。' },
      ],
    },
    unknownsSection: {
      heading: '资料未知时会怎样显示？',
      text: 'HDB 尚未公布的项目名称、价格、户型或等待时间会保留为“尚未公布”或“未知”。未知项目不会因此被算作符合，也不会被算作不符合。工具把结果分为符合已回答条件、因资料不足暂无法判断，以及存在条件取舍；它不会给项目排名，也不会替你选出唯一赢家。',
    },
    toolLinksSection: {
      heading: '按你的问题选择英文工具',
      items: [
        { href: '/', label: '英文互动地图', description: '：按四项条件缩小项目范围，并查看已记录的周边设施。' },
        { href: '/bto-projects', label: '英文 BTO 项目目录', description: '：浏览已推出、已宣布及规划中的项目记录。' },
        { href: '/tools/dia-calculator', label: '英文 DIA 计算器', description: '：查看指定延期收入评估情景下的付款与资金估算；不判断资格。' },
        { href: '/tools/bto-roadmap', label: '英文 BTO 资金时间表', description: '：按假设的储蓄和付款时间，查看现金与 CPF 的月度规划。' },
        { href: '/methodology', label: '英文资料与筛选方法', description: '：了解资料来源、未知值处理和距离限制。' },
      ],
    },
    sourcesSection: {
      heading: '先以 HDB 官方资料为准',
      text: 'Where To BTO 提供项目浏览和假设情景，不受 HDB 委托，也不处理申请。请直接核对 HDB 对销售活动、项目详情、资格和购买流程的最新说明。',
      items: [
        { agency: '新加坡建屋发展局（HDB）', description: '新组屋购买流程', href: hdbProcess, linkText: 'Process for Buying a New Flat ↗' },
        { agency: '新加坡建屋发展局（HDB）', description: 'BTO、SBF 与开放预订的销售方式', href: hdbModes, linkText: 'Modes of Sale ↗' },
      ],
    },
    callout: {
      heading: '本页语言范围',
      text: '本页是 Where To BTO 的简体中文产品介绍。互动地图、项目目录和资金工具目前为英文界面。',
      href: '/',
      linkText: '返回英文首页',
    },
  },
  ms: {
    title: 'Bandingkan projek BTO di Singapura',
    description: 'Pilih projek mengikut perjalanan ke tempat kerja, bajet, kemudahan berdekatan dan anggaran masa menunggu. Baca panduan dalam Bahasa Melayu.',
    note: 'Where To BTO ialah alat bebas. Jarak pada peta ialah anggaran garis lurus. Semak perjalanan sebenar dan sahkan harga serta kelayakan dengan HDB. Maklumat yang belum diterbitkan kekal neutral dalam perbandingan.',
    map: 'Buka peta (Inggeris)',
    tools: 'Kalkulator (Inggeris)',
    locale: 'ms_SG',
  },
  ta: {
    title: 'சிங்கப்பூரில் BTO வீட்டுத் திட்டங்களை ஒப்பிடுங்கள்',
    description: 'வேலைக்கான பயணம், செலவு, அருகிலுள்ள வசதிகள், காத்திருக்கும் காலம் ஆகியவற்றைக் கொண்டு திட்டங்களைத் தேருங்கள். தமிழில் வழிகாட்டிகளைப் படியுங்கள்.',
    note: 'Where To BTO ஒரு சுயாதீனத் தளம். வரைபடம் தோராயமான நேர்கோட்டுத் தொலைவைக் காட்டுகிறது. பயணப் பாதையைச் சரிபார்த்து விலையையும் தகுதியையும் HDB-யிடம் உறுதிசெய்யுங்கள். தெரியாத விவரங்கள் ஒப்பீட்டில் நடுநிலையில் இருக்கும்.',
    map: 'வரைபடம் (ஆங்கிலம்)',
    tools: 'கணிப்பான்கள் (ஆங்கிலம்)',
    locale: 'ta_SG',
  },
};

type Language = keyof typeof introductions;

export function landingMetadata(language: Language): Metadata {
  const { title, description, openGraphTitle, openGraphDescription, locale } = introductions[language];
  const canonical = homePaths[language];
  return {
    title,
    description,
    alternates: { canonical, languages: homeAlternates },
    openGraph: {
      title: openGraphTitle ?? title,
      description: openGraphDescription ?? description,
      url: canonical,
      type: 'website',
      locale,
      alternateLocale: ['en_SG', 'zh_CN', 'ms_SG', 'ta_SG'].filter((tag) => tag !== locale),
    },
  };
}

export function LanguageLanding({ language }: { language: Language }) {
  const copy = introductions[language];
  return (
    <main className="content-main narrow-content" lang={language}>
      <LanguageLinks current={language} paths={homePaths} label={copy.languageLabel ?? articleUi[language].language} />
      <header className="content-hero">
        {copy.eyebrow && <p className="data-line">{copy.eyebrow}</p>}
        <h1>{copy.heading ?? copy.title}</h1>
        <p>{copy.intro ?? copy.description}</p>
        {copy.note && <p>{copy.note}</p>}
        <div className="hero-actions">
          <Link className="primary-link" href="/">{copy.map}</Link>
          <Link className="secondary-link" href={copy.secondaryHref ?? '/tools'}>{copy.tools}</Link>
        </div>
      </header>
      <GuideDirectory language={language} />
      {copy.criteriaSection && (
        <section className="content-section">
          <h2>{copy.criteriaSection.heading}</h2>
          <div className="article-body">
            {copy.criteriaSection.items.map((item) => (
              <section key={item.heading}>
                <h3>{item.heading}</h3>
                <p>{item.text}</p>
              </section>
            ))}
          </div>
        </section>
      )}
      {copy.unknownsSection && (
        <section className="content-section">
          <h2>{copy.unknownsSection.heading}</h2>
          <p>{copy.unknownsSection.text}</p>
        </section>
      )}
      {copy.toolLinksSection && (
        <section className="content-section">
          <h2>{copy.toolLinksSection.heading}</h2>
          <ul>
            {copy.toolLinksSection.items.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
                {item.description}
              </li>
            ))}
          </ul>
        </section>
      )}
      {copy.sourcesSection && (
        <section className="content-section">
          <h2>{copy.sourcesSection.heading}</h2>
          <p>{copy.sourcesSection.text}</p>
          <ul className="source-register">
            {copy.sourcesSection.items.map((item) => (
              <li key={item.href}>
                <div>
                  <strong>{item.agency}</strong>
                  <span>{item.description}</span>
                </div>
                <a href={item.href} rel="noreferrer">{item.linkText}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {copy.callout && (
        <aside className="content-callout">
          <h2>{copy.callout.heading}</h2>
          <p>{copy.callout.text}</p>
          <Link className="secondary-link" href={copy.callout.href}>{copy.callout.linkText}</Link>
        </aside>
      )}
    </main>
  );
}
