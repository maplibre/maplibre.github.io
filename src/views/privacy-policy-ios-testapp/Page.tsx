import type { PageMetadata as Metadata } from '@/lib/seo';
import { ContentPage } from '@/components/content/ContentPage';
import { sitePages } from '@/content/site';

export const metadata: Metadata = { title: sitePages.privacy.title || 'Privacy policy', robots: { index: true } };

export default function PrivacyPage() {
  return <ContentPage eyebrow="Legal" title={sitePages.privacy.title || 'Privacy policy'} html={sitePages.privacy.html} />;
}
