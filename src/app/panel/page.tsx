import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LogoMark } from "@/components/LogoMark";
import { SpaPanel } from "@/components/panel/SpaPanel";
import { DEV_LOGIN, SESSION_COOKIE, sessionEmail } from "@/lib/panel-auth";

export const metadata: Metadata = { title: "Panel del spa", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  entrada: "No pudimos completar la entrada con Google. Intenta de nuevo.",
  permiso: "Esa cuenta no tiene acceso al panel. Entra con la cuenta del spa.",
};

export default async function PanelPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const email = sessionEmail((await cookies()).get(SESSION_COOKIE)?.value);
  if (email) return <SpaPanel email={email} />;

  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  return (
    <section className="bg-blush flex min-h-dvh items-center justify-center px-5 py-16">
      <div className="w-full max-w-md rounded-[28px] bg-white p-8 text-center ring-1 ring-sand-200 sm:p-10">
        <LogoMark className="mx-auto h-16 w-16 text-plum" />
        <h1 className="mt-5 text-4xl">Panel del spa</h1>
        <p className="mt-3 text-ink-soft">Entra con la cuenta de Google de AMARA para ver y gestionar las citas.</p>
        {message && (
          <p role="alert" className="mt-6 rounded-2xl bg-rose-100 px-4 py-3 text-sm text-wine-800">
            {message}
          </p>
        )}
        {/* Enlace normal: la ruta responde con una redirección a Google. */}
        <a href="/api/panel/entrar" className="btn btn-primary mt-8 w-full">
          Entrar con Google
        </a>
        {DEV_LOGIN && (
          <a href="/api/panel/entrar?prueba" className="mt-5 inline-block text-sm text-plum underline underline-offset-4">
            Entrar en modo de prueba (solo en este computador)
          </a>
        )}
      </div>
    </section>
  );
}
