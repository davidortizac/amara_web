/** Resalta el momento que encabeza una indicación: "Días 1 a 4: usa…". */
export function CareText({ children }: { children: string }) {
  const at = children.indexOf(": ");
  if (at < 0 || !/^(Primeras|Días|Semanas|Protección|Pausa)/.test(children)) return <span>{children}</span>;
  return (
    <span>
      <strong className="font-medium text-wine-800">{children.slice(0, at + 1)}</strong>
      {children.slice(at + 1)}
    </span>
  );
}
