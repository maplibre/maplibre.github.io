/** Renders sanitized HTML imported from maplibre.org (see scripts/import-content.py). */
export function Prose({ html, className = '' }: { html: string; className?: string }) {
  return <div className={`ml-prose-content ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}
