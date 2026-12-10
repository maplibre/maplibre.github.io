const base = import.meta.env.PUBLIC_BASE_PATH ?? '';

/** Official MapLibre logos from https://maplibre.org/brand-assets/. */
export function Logo({ variant = 'dark', height = 26 }: { variant?: 'dark' | 'light'; height?: number }) {
  const src = `${base}/brand/maplibre-logo-for-${variant === 'dark' ? 'dark' : 'light'}-bg.svg`;
  return (
    <img
      suppressHydrationWarning
      src={src}
      alt="MapLibre"
      height={height}
      width={Math.round(height * 4.27)}
      style={{ height, width: 'auto' }}
    />
  );
}
