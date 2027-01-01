/**
 * Logotipo de AMARA (public/logo-amara.svg, vectorizado del catálogo). Se pinta
 * como máscara para usar el color del texto y descargarse una sola vez.
 */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`block aspect-[1865/985] bg-current [mask:url(/logo-amara.svg)_center/contain_no-repeat] ${className}`}
    />
  );
}
