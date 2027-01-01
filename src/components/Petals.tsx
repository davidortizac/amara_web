/** Flor de cuatro pétalos de la línea gráfica de AMARA (decorativa). */
export function Petals({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className={`pointer-events-none absolute ${className}`} fill="currentColor">
      {[20, 110, 200, 290].map((r) => (
        <path key={r} d="M0 0C34-22 38-66 4-98C-34-70-34-24 0 0Z" transform={`rotate(${r})`} />
      ))}
    </svg>
  );
}
