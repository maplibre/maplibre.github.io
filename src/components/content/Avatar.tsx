/**
 * A person's avatar (resized through lib/avatars), or their initials when there is no image.
 */
import { avatarSrc } from '@/lib/avatars';

export function Avatar({ src, name, size = 40 }: { src?: string; name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return src ? (
    <img
      className="ml-avatar"
      src={avatarSrc(src, size)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      style={{ width: size, height: size }}
    />
  ) : (
    <span className="ml-avatar ml-avatar--initials" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>
      {initials}
    </span>
  );
}
