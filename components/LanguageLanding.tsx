import type { Metadata } from 'next';
import Link from 'next/link';
import { GuideDirectory } from '@/components/GuideDirectory';
import { LanguageLinks } from '@/components/LanguageLinks';
import { articleUi } from '@/components/LocalizedArticle';
import { homeAlternates, homePaths } from '@/lib/languages';

const introductions = {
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
  const { title, description, locale } = introductions[language];
  const canonical = homePaths[language];
  return {
    title, description,
    alternates: { canonical, languages: homeAlternates },
    openGraph: { title, description, url: canonical, type: 'website', locale, alternateLocale: ['en_SG', 'zh_CN', 'ms_SG', 'ta_SG'].filter(tag => tag !== locale) },
  };
}

export function LanguageLanding({ language }: { language: Language }) {
  const copy = introductions[language];
  return <main className="content-main narrow-content" lang={language}>
    <LanguageLinks current={language} paths={homePaths} label={articleUi[language].language} />
    <header className="content-hero">
      <h1>{copy.title}</h1>
      <p>{copy.description}</p>
      <p>{copy.note}</p>
      <div className="hero-actions">
        <Link className="primary-link" href="/">{copy.map}</Link>
        <Link className="secondary-link" href="/tools">{copy.tools}</Link>
      </div>
    </header>
    <GuideDirectory language={language} />
  </main>;
}
