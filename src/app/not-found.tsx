import Link from "next/link";
import { Petals } from "@/components/Petals";
import { GemHeart } from "@/components/icons";

export default function NotFound() {
  return (
    <section className="bg-blush relative flex min-h-[80dvh] items-center overflow-hidden pt-24">
      <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
      <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
      <div className="relative mx-auto max-w-xl px-5 text-center">
        <GemHeart className="mx-auto h-12 w-12 text-mauve-500" strokeWidth={2} />
        <h1 className="mt-6 text-5xl md:text-6xl">
          Este camino <span className="text-plum">no existe</span>
        </h1>
        <p className="mt-5 text-lg text-ink-soft">Respira. Te llevamos de vuelta a un lugar tranquilo.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link href="/" className="btn btn-primary">Ir al inicio</Link>
          <Link href="/servicios" className="btn btn-ghost">Ver servicios</Link>
        </div>
      </div>
    </section>
  );
}
