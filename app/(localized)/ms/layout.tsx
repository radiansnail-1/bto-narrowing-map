import { LocalizedShell, localizedMetadata } from '@/components/LocalizedShell';

export const metadata = localizedMetadata;
export default function MalayLayout({ children }: { children: React.ReactNode }) {
  return <LocalizedShell language="ms">{children}</LocalizedShell>;
}
