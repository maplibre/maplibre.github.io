interface Props {
  /** Short caption under the pin. */
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  /** `dark` for dark surfaces (default), `light` for paper/white ones, `auto` follows the theme. */
  tone?: 'dark' | 'light' | 'auto';
  /** 0–1: adds a determinate progress bar under the label. */
  progress?: number;
  /** Announce to assistive tech (role=status). Leave off when a parent already does. */
  announce?: boolean;
}

/**
 * The site-wide loading indicator: the MapLibre pin (paths from the brand mark at
 * maplibre.org/brand-assets) drops onto its base, sends out a ripple and lifts again. Used for live
 * maps, style switches, the 3D layer build and page transitions. CSS only; static under reduced motion.
 */
export function MapLoader({ label = 'Loading map', size = 'md', tone = 'dark', progress, announce }: Props) {
  return (
    <span
      className={`ml-loader ml-loader--${size}`}
      data-tone={tone}
      {...(announce ? { role: 'status', 'aria-live': 'polite' as const } : { 'aria-hidden': true })}
    >
      <svg className="ml-loader__svg" viewBox="-20 -40 222 340" fill="none">
        {/* Ripple on the ground where the pin lands */}
        <ellipse className="ml-loader__ripple" cx="90" cy="262" rx="60" ry="12" />
        {/* Base (the slab under the pin) */}
        <path
          className="ml-loader__base"
          d="m 58.49,238.338 c -4.075,-0.027 -7.408,4.48 -7.444,10.065 l -0.184,28.269 c -0.037,5.585 3.237,10.134 7.313,10.161 l 62.385,0.406 c 4.075,0.026 7.408,-4.48 7.444,-10.065 l 0.184,-28.269 c 0.037,-5.586 -3.237,-10.135 -7.313,-10.161 z"
        />
        {/* Pin */}
        <path
          className="ml-loader__pin"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M 91.32,0.578 C 41.994,0.258 1.624,37.59 1.323,83.793 c -0.266,40.912 19.964,60.885 41.871,82.513 15.273,15.078 31.36,30.96 41.885,55.302 0.71,0.577 1.185,0.962 1.389,1.144 a 5.164,5.164 0 0 0 3.398,1.286 5.172,5.172 0 0 0 3.416,-1.241 c 0.055,-0.049 0.156,-0.092 0.28,-0.145 0.34,-0.146 0.857,-0.368 1.124,-0.983 10.49,-24.11 26.806,-39.778 42.388,-54.74 22.189,-21.307 42.888,-41.184 43.153,-81.972 C 180.528,38.753 140.647,0.9 91.32,0.578 Z m -0.86,132.349 c 24.424,0.159 44.356,-19.81 44.517,-44.602 0.161,-24.792 -19.509,-45.019 -43.934,-45.178 -24.425,-0.159 -44.356,19.81 -44.518,44.602 -0.161,24.792 19.509,45.019 43.934,45.178 z"
        />
      </svg>
      <span className="ml-loader__label">{label}</span>
      {progress !== undefined && (
        <span className="ml-loader__bar" aria-hidden>
          <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress))})` }} />
        </span>
      )}
    </span>
  );
}
