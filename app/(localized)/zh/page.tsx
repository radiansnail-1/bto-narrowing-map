import { LanguageLanding, landingMetadata } from '@/components/LanguageLanding';

export const metadata = landingMetadata('zh-Hans');
export default function ChineseLandingPage() {
  return <LanguageLanding language="zh-Hans" />;
}
