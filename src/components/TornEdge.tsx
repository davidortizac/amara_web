/** Borde de papel rasgado, como las franjas del catálogo. */
export function TornEdge({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg
      className={`block h-6 w-full md:h-10 ${flip ? "rotate-180" : ""} ${className}`}
      viewBox="0 0 1200 40"
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M0 40V18l24-5 30 7 22-9 34 6 26-8 40 9 28-6 36 5 22-10 38 8 30-4 26 7 34-9 28 6 40-5 24 8 36-7 30 4 22-8 38 9 28-5 34 6 26-9 40 7 22-4 36 8 30-7 28 5 34-8 24 6 38-4 26 7 30-9 36 8 22-5 40 6 28-7 32 5 24-6 38 8 26-4 34 6V40Z"
      />
    </svg>
  );
}
