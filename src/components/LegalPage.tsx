import type { ReactNode } from "react";
import { Petals } from "./Petals";

export function LegalPage({ eyebrow, title, updated, children }: { eyebrow: string; title: string; updated: string; children: ReactNode }) {
  return (
    <>
      <section className="bg-blush relative overflow-hidden pb-12 pt-36 md:pt-40">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto max-w-3xl px-5 text-center">
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 text-4xl leading-tight md:text-5xl">{title}</h1>
          <p className="mt-4 text-sm text-ink-soft">Última actualización: {updated}</p>
        </div>
      </section>
      <article className="mx-auto max-w-3xl px-5 py-14 leading-relaxed text-ink-soft [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-3xl [&_li]:mt-1.5 [&_p]:mt-3 [&_strong]:font-medium [&_strong]:text-wine-800 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:marker:text-mauve-500">
        {children}
      </article>
    </>
  );
}
