import { notFound } from 'next/navigation';
import { isArticleLanguage } from '@/data/article-bundles';
import { projectLocationMetadata, TranslatedTampinesBliss } from '@/components/TampinesBlissLocation';
export const dynamicParams = false;
export function generateStaticParams() { return [{ slug: 'tampines-bliss' }]; }
type Props = { params: Promise<{ language: string; slug: string }> };
export async function generateMetadata({ params }: Props) { const { language, slug } = await params; if (slug !== 'tampines-bliss' || !isArticleLanguage(language) || language === 'en') return {}; return projectLocationMetadata(language); }
export default async function ProjectLocation({ params }: Props) { const { language, slug } = await params; if (slug !== 'tampines-bliss' || !isArticleLanguage(language) || language === 'en') notFound(); return <TranslatedTampinesBliss language={language} />; }
