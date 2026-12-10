/** Plain-text summary from a post's HTML: keeps link text (the imported listing summaries drop it). */
export function summarize(html: string, max = 200) {
  const first = html.split(/<\/p>/i).find((p) => p.replace(/<[^>]+>/g, '').trim().length > 40) ?? html;
  const text = first
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}
