import { guidelinesMarkdown } from '@/content/designGuidelines';

/** The design guidelines as one Markdown file, /design-guidelines.md. */
export function GET() {
  return new Response(guidelinesMarkdown(), {
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
}
