export const ARTICLE_LANGUAGES = ['en', 'zh-Hans', 'ms', 'ta'] as const;
export type ArticleLanguage = typeof ARTICLE_LANGUAGES[number];

export const languageNames = {
  en: 'English',
  'zh-Hans': '简体中文',
  ms: 'Bahasa Melayu',
  ta: 'தமிழ்',
} satisfies Record<ArticleLanguage, string>;

export const homePaths = {
  en: '/',
  'zh-Hans': '/zh',
  ms: '/ms',
  ta: '/ta',
} satisfies Record<ArticleLanguage, string>;

export const homeAlternates = {
  'en-SG': homePaths.en,
  'zh-Hans': homePaths['zh-Hans'],
  ms: homePaths.ms,
  ta: homePaths.ta,
  'x-default': homePaths.en,
};
