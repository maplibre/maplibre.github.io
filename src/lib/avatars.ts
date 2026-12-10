/** Request a sharp GitHub avatar at the rendered size (retina-aware). */
export function avatarSrc(src: string, px: number) {
  if (!src) return src;
  if (src.includes('avatars.githubusercontent.com')) {
    const u = new URL(src);
    u.searchParams.set('s', String(Math.min(460, Math.round(px * 2))));
    return u.toString();
  }
  return src;
}
