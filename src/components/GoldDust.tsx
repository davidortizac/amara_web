/** Destellos dorados decorativos (determinísticos para evitar diferencias de hidratación). */
function makeDots(count: number, seed: number) {
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: count }, () => ({
    x: rand() * 100,
    y: rand() * 100,
    r: 0.6 + rand() * 1.8,
    o: 0.35 + rand() * 0.55,
  }));
}

export function GoldDust({ count = 60, className = "", seed = 7 }: { count?: number; className?: string; seed?: number }) {
  const dots = makeDots(count, seed);
  return (
    <svg className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} aria-hidden preserveAspectRatio="none">
      <defs>
        <radialGradient id={`gd-${seed}`}>
          <stop offset="0%" stopColor="#f3e2bb" />
          <stop offset="100%" stopColor="#bf9656" />
        </radialGradient>
      </defs>
      {dots.map((d, i) => (
        <circle key={i} cx={`${d.x}%`} cy={`${d.y}%`} r={d.r} fill={`url(#gd-${seed})`} opacity={d.o} />
      ))}
    </svg>
  );
}

/** Vetas doradas del mármol, como en el catálogo. */
export function GoldVeins({ className = "" }: { className?: string }) {
  return (
    <svg className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden fill="none">
      <defs>
        <linearGradient id="vein" x1="0" x2="1">
          <stop offset="0" stopColor="#bf9656" stopOpacity="0" />
          <stop offset=".5" stopColor="#d4b37a" stopOpacity=".9" />
          <stop offset="1" stopColor="#bf9656" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M-40 620C180 540 260 660 430 560s210-260 420-250 260 120 400 60" stroke="url(#vein)" strokeWidth="1.4" />
      <path d="M760-20c-40 120 30 190-10 300s-150 150-120 280 120 180 90 280" stroke="url(#vein)" strokeWidth="1" />
      <path d="M1250 460c-160-10-210 90-350 90s-190-80-300-40" stroke="url(#vein)" strokeWidth=".8" />
    </svg>
  );
}
