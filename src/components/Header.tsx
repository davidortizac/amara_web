"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { Close, Menu } from "./icons";

const NAV = [
  { href: "/servicios", label: "Servicios" },
  { href: "/cuidados", label: "Cuidados" },
  { href: "/#experiencia", label: "Experiencia" },
  { href: "/#equipo", label: "Tu especialista" },
  { href: "/mis-reservas", label: "Mis reservas" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Cierra el menú al navegar (ajuste de estado durante el render, patrón recomendado por React).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-700 ease-[var(--ease-silk)] ${
        scrolled || open ? "bg-cream/85 shadow-[0_10px_40px_-30px_rgba(135,50,84,0.5)] backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className={`mx-auto flex max-w-7xl items-center justify-between px-5 transition-all duration-700 md:px-8 ${scrolled ? "py-3" : "py-5"}`}>
        <Logo className={scrolled || open ? "h-12" : "h-14 md:h-[4.5rem]"} />
        <nav aria-label="Principal" className="hidden items-center gap-7 lg:flex xl:gap-9">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`relative text-[0.9rem] text-wine-800 transition-colors hover:text-plum after:absolute after:-bottom-1.5 after:left-0 after:h-px after:bg-mauve-500 after:transition-all after:duration-500 ${
                pathname === n.href ? "after:w-full" : "after:w-0 hover:after:w-full"
              }`}
            >
              {n.label}
            </Link>
          ))}
          <Link href="/reservar" className="btn btn-primary !px-6 !py-3">
            Reservar
          </Link>
        </nav>
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-wine-800 lg:hidden"
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <Close className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <nav aria-label="Móvil" className="h-[calc(100dvh-72px)] overflow-y-auto border-t border-sand-200 px-6 pb-10 pt-8 lg:hidden">
          <ul className="space-y-1">
            {[{ href: "/", label: "Inicio" }, ...NAV].map((n, i) => (
              <li key={n.href} className="animate-fade-up" style={{ animationDelay: `${i * 60}ms` }}>
                <Link href={n.href} className="block border-b border-sand-200/80 py-4 font-display text-3xl text-wine-800">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/reservar" className="btn btn-primary mt-10 w-full">
            Reservar mi experiencia
          </Link>
        </nav>
      )}
    </header>
  );
}
