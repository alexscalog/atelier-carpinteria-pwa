import React from 'react';

/**
 * Minimalist Greek classical line-art bust of Goddess Demeter
 * with Grecian profile, draped chiton neckline, and delicate wheat-stalk crown.
 */
export default function DemeterLogo({ size = 28, className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle classical outer ring */}
      <circle cx="32" cy="32" r="29" strokeOpacity="0.34" strokeWidth="1.2" />

      {/* Wheat wreath / crown of Demeter (espigas minimalistas) */}
      <path d="M23 19 C26 12.5, 34 10.5, 42 13.5" strokeWidth="1.45" />
      <path d="M27.5 14.2 L25.2 10.2" strokeWidth="1.35" />
      <path d="M32.5 12.4 L31.6 8.2" strokeWidth="1.35" />
      <path d="M37.5 12.6 L38.4 8.6" strokeWidth="1.35" />
      <path d="M41.8 14.3 L45.2 11.4" strokeWidth="1.35" />
      {/* Tiny wheat grain accents */}
      <path d="M29.8 12.9 L28.2 10.6" strokeWidth="1.2" />
      <path d="M35.2 12.2 L35.2 9.4" strokeWidth="1.2" />

      {/* Classical Greek profile: brow, straight nose, gentle lips, chin */}
      <path d="M23.5 19.5 C22.5 22, 22.3 24, 21.8 25.5 L19.2 30.8 C18.8 31.6, 19.3 32.3, 20.5 32.4 L21.7 32.5 C21.1 33.8, 21.3 34.8, 22.4 35.1 C21.8 36.1, 22.2 37.3, 23.6 37.6 C25.2 37.9, 26.8 37.6, 28.2 36.8" />
      {/* Serene downward gaze eye & brow line */}
      <path d="M23.2 26.8 C24.6 26.3, 26.1 26.5, 27.1 27.2" strokeWidth="1.35" />
      <path d="M24.2 28.6 C25.1 29.1, 26.1 29.0, 26.8 28.5" strokeWidth="1.3" />

      {/* Wavy classical hair swept back into Grecian chignon (moño griego) */}
      <path d="M24 19.5 C29 17.2, 36.5 17.4, 41 21.5 C44.2 24.5, 44.8 29.5, 43 33.5" />
      <path d="M27.5 22.2 C31.5 21.2, 36 22.2, 39.2 25.4" strokeWidth="1.35" />
      <path d="M30.5 26.2 C33.8 26.2, 36.8 27.5, 38.8 30.2" strokeWidth="1.3" />
      {/* Chignon bun at nape */}
      <path d="M43 26.5 C46.8 26.8, 48.2 30.5, 46.2 33.8 C44.5 36.4, 40.8 36.5, 39.2 34.4" />
      <path d="M43.2 29.4 C44.8 30.1, 44.8 32.2, 43.2 33.2" strokeWidth="1.25" />

      {/* Graceful neck and sculpted Greek bust & chiton drapery */}
      <path d="M27.8 37.4 C27.8 41.2, 26.8 44, 24.2 46.2" />
      <path d="M37.4 34.8 C36.6 39.2, 37.5 43.2, 41.2 46" />
      {/* Shoulders & draped tunic folds */}
      <path d="M16.5 52.8 C18.2 48.2, 21.2 46.6, 24.2 46.2 C28.2 49.4, 34.4 49.6, 41.2 46 C44.4 47.0, 46.8 49.2, 48.2 52.8" />
      <path d="M23.5 48.2 C27.5 51.6, 33.8 52.0, 39.8 48.6" strokeWidth="1.3" />
      {/* Classical pedestal hairline */}
      <path d="M18 55.2 L46 55.2" strokeWidth="1.5" />
    </svg>
  );
}
