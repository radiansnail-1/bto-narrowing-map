import { LocalizedShell, localizedMetadata } from '@/components/LocalizedShell';

export const metadata = localizedMetadata;
export default function ChineseLayout({ children }: { children: React.ReactNode }) {
  return <LocalizedShell language="zh-Hans">{children}</LocalizedShell>;
}
