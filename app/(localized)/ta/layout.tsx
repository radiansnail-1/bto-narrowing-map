import { LocalizedShell, localizedMetadata } from '@/components/LocalizedShell';

export const metadata = localizedMetadata;
export default function TamilLayout({ children }: { children: React.ReactNode }) {
  return <LocalizedShell language="ta">{children}</LocalizedShell>;
}
