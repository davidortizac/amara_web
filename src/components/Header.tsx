"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { ChevronDown, Close, Menu } from "./icons";

type NavItem = { href: string; label: string; children?: { href: string; label: string }[] };

const NAV: NavItem[] = [
  { href: "/servicios", label: "Servicios" },
  {
    href: "/cuidados",
    label: "Cuidados",
    children: [
      { href: "/cuidados", label: "Cuidado facial" },
      { href: "/cuidados/corporal", label: "Cuidado corporal" },
    ],
  },
  { href: "/#experiencia", label: "Experiencia" },
  { href: "/#equipo", label: "Equipo" },
  { href: "/mis-reservas", label: "Mis reservas" },
];

const navLink = (active: boolean) =>
  `relative text-[0.9rem] text-wine-800 transition-colors hover:text-plum after:absolute after:-bottom-1.5 after:left-0 after:h-px after:bg-mauve-500 after:transition-all after:duration-500 ${
    active ? "after:w-full" : "after:w-0 hover:after:w-full"
  }`;

/** Opción del menú con subpáginas: se abre al pasar el cursor, con clic o con el teclado. */
function NavGroup({ item, pathname }: { item: NavItem; pathname: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="group relative"
      onMouseLeave={() => setOpen(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="menu-cuidados"
        onClick={() => setOpen((o) => !o)}
        className={`${navLink(pathname.startsWith(item.href))} flex cursor-pointer items-center gap-1`}
      >
        {item.label}
        <ChevronDown className={`h-4 w-4 text-mauve-500 transition-transform duration-300 group-hover:rotate-180 ${open ? "rotate-180" : ""}`} />
      </button>
      <div id="menu-cuidados" className={`absolute left-1/2 top-full -translate-x-1/2 pt-4 group-hover:block ${open ? "block" : "hidden"}`}>
        <ul className="w-52 rounded-3xl bg-cream p-2 shadow-[0_20px_50px_-25px_rgba(135,50,84,0.55)] ring-1 ring-sand-200">
          {item.children!.map((c) => (
            <li key={c.href}>
              <Link
                href={c.href}
                aria-current={pathname === c.href ? "page" : undefined}
                onClick={() => setOpen(false)}
                className={`block rounded-2xl px-4 py-3 text-[0.9rem] text-wine-800 transition-colors hover:bg-rose-100 ${pathname === c.href ? "bg-rose-50" : ""}`}
              >
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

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
          {NAV.map((n) =>
            n.children ? (
              <NavGroup key={n.href} item={n} pathname={pathname} />
            ) : (
              <Link key={n.href} href={n.href} className={navLink(pathname === n.href)}>
                {n.label}
              </Link>
            ),
          )}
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
            {[{ href: "/", label: "Inicio" }, ...NAV.flatMap((n) => n.children ?? [n])].map((n, i) => (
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
