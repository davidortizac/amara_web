import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const base = (p: P): P => ({
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  ...p,
});

/** Corazón facetado del logotipo AMARA. */
export function GemHeart(p: P) {
  return (
    <svg {...base(p)} viewBox="0 0 64 56" strokeWidth={p.strokeWidth ?? 2}>
      <path d="M32.0 8.0L17.1 1.5L2.2 17.4L8.3 33.8L32.0 55.3L55.7 33.8L61.8 17.4L46.9 1.5Z" />
      <path d="M32.0 8.0L37.5 14.8L32.0 21.3L26.5 14.8ZM17.1 1.5L23.9 25.2M46.9 1.5L40.1 25.2M2.2 17.4L23.9 25.2M61.8 17.4L40.1 25.2M8.3 33.8L23.9 25.2M55.7 33.8L40.1 25.2M27.9 16.7L23.9 25.2M36.1 16.7L40.1 25.2M32.0 55.3L23.9 25.2M32.0 55.3L40.1 25.2M32.0 21.3L32.0 55.3" />
    </svg>
  );
}

export function Diamond(p: P) {
  return (
    <svg {...base(p)}>
      <path d="M6 4h12l4 5-10 11L2 9Z" />
      <path d="M2 9h20M9 4 7.5 9 12 20M15 4l1.5 5L12 20" />
    </svg>
  );
}

export const ArrowRight = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
export const ArrowLeft = (p: P) => (
  <svg {...base(p)}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);
export const ChevronDown = (p: P) => (
  <svg {...base(p)}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
export const ChevronLeft = (p: P) => (
  <svg {...base(p)}>
    <path d="m15 6-6 6 6 6" />
  </svg>
);
export const ChevronRight = (p: P) => (
  <svg {...base(p)}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);
export const Check = (p: P) => (
  <svg {...base(p)}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const Plus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const Close = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const Menu = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 8h16M4 16h16" />
  </svg>
);
export const Clock = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
export const Calendar = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </svg>
);
export const User = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
  </svg>
);
export const Users = (p: P) => (
  <svg {...base(p)}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 19.5c1-3.2 3.4-5 6.5-5s5.5 1.8 6.5 5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.7.7 2.9 2.2 3.5 4.7" />
  </svg>
);
export const Sparkle = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z" />
    <path d="M19 16c.2 1.6.9 2.3 2.5 2.5-1.6.2-2.3.9-2.5 2.5-.2-1.6-.9-2.3-2.5-2.5 1.6-.2 2.3-.9 2.5-2.5Z" />
  </svg>
);
export const Leaf = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15" />
    <path d="M5 19c3-3 6-6 10-9" />
  </svg>
);
export const Heart = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z" />
  </svg>
);
export const Shield = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 3 5 6v5.5c0 4.4 3 8 7 9.5 4-1.5 7-5.1 7-9.5V6Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);
export const Cup = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 10h13v3a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6Z" />
    <path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H16M8 3c-.8 1 .8 2 0 3M12 3c-.8 1 .8 2 0 3" />
  </svg>
);
export const Card = (p: P) => (
  <svg {...base(p)}>
    <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
    <path d="M3 10h18M7 15h3" />
  </svg>
);
export const MapPin = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 21s-6.5-6-6.5-11.2A6.5 6.5 0 0 1 12 3.3a6.5 6.5 0 0 1 6.5 6.5C18.5 15 12 21 12 21Z" />
    <circle cx="12" cy="9.8" r="2.3" />
  </svg>
);
export const Mail = (p: P) => (
  <svg {...base(p)}>
    <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
    <path d="m4 7 8 6 8-6" />
  </svg>
);
export const Send = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 12 20 4l-5 16-3.5-6.5Z" />
    <path d="M11.5 13.5 20 4" />
  </svg>
);
export const Download = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
  </svg>
);
export const ArrowUp = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 19V5M6 11l6-6 6 6" />
  </svg>
);

/* Redes sociales (relleno sólido). */
const solid = (p: P): P => ({ width: 20, height: 20, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true, ...p });

export const Instagram = (p: P) => (
  <svg {...base(p)}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
  </svg>
);
export const Facebook = (p: P) => (
  <svg {...solid(p)}>
    <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4a21 21 0 0 0-2.3-.1c-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21Z" />
  </svg>
);
export const TikTok = (p: P) => (
  <svg {...solid(p)}>
    <path d="M16.6 3c.3 2.2 1.6 3.6 3.9 3.8v2.6a6.7 6.7 0 0 1-3.8-1.2v6.3c0 3.5-2.5 5.9-5.8 5.9A5.6 5.6 0 0 1 5.3 15c0-3.4 2.9-6 6.6-5.5v2.8c-1.8-.4-3.6.7-3.6 2.7a2.8 2.8 0 0 0 2.9 2.8c1.7 0 2.8-1.1 2.8-3.2V3Z" />
  </svg>
);
export const WhatsApp = (p: P) => (
  <svg {...solid(p)}>
    <path d="M12 2.8a9.1 9.1 0 0 0-7.8 13.8L3 21l4.5-1.2A9.1 9.1 0 1 0 12 2.8Zm0 16.6a7.5 7.5 0 0 1-3.8-1l-.3-.2-2.7.7.7-2.6-.2-.3A7.5 7.5 0 1 1 12 19.4Zm4.1-5.6c-.2-.1-1.3-.7-1.6-.7s-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.1 6.1 0 0 1-3-2.6c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.8 2c0 1.2.9 2.3 1 2.5s1.7 2.6 4.1 3.6c1.5.7 2.1.7 2.9.6.5-.1 1.3-.6 1.5-1.1s.2-1 .1-1.1-.2-.2-.4-.3Z" />
  </svg>
);

export const SOCIAL_ICONS = { instagram: Instagram, facebook: Facebook, tiktok: TikTok } as const;
