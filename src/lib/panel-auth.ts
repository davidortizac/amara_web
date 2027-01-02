import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { BUSINESS } from "@/content/business";
import { json, limited, originOf } from "./api";
import { safeEqual, sign } from "./signing";

/**
 * Acceso al panel del spa: se entra con la cuenta de Google del negocio, sin
 * contraseñas propias. Solo pasan los correos de PANEL_EMAILS (separados por
 * coma; por defecto, el correo de contacto). La sesión es una cookie firmada
 * de 12 horas y la lista de correos se revisa en cada solicitud.
 */
const PROD = process.env.NODE_ENV === "production";
// El prefijo __Host- exige HTTPS y ata la cookie a este dominio.
export const SESSION_COOKIE = PROD ? "__Host-amara_panel" : "amara_panel";
const FLOW_COOKIE = PROD ? "__Host-amara_entrada" : "amara_entrada";
const SESSION_S = 12 * 3600;
const FLOW_S = 600;

/** Entrada sin Google, solo en `next dev` con el calendario de prueba. */
export const DEV_LOGIN = process.env.NODE_ENV === "development" && (process.env.CALENDAR_PROVIDER ?? "mock") === "mock";

export function isAllowed(email: string): boolean {
  const list = (process.env.PANEL_EMAILS || BUSINESS.email).split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

function seal(scope: string, data: object): string {
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${payload}.${sign(`${scope}:${payload}`, 43)}`;
}

function unseal<T extends { exp: number }>(scope: string, value: string | undefined): T | null {
  const [payload, mac, extra] = (value ?? "").split(".");
  if (!payload || !mac || extra !== undefined || !safeEqual(mac, sign(`${scope}:${payload}`, 43))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as T;
    return data.exp > Date.now() / 1000 ? data : null;
  } catch {
    return null;
  }
}

const expiry = (seconds: number) => Math.floor(Date.now() / 1000) + seconds;
const cookie = (name: string, value: string, maxAge: number) =>
  `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${PROD ? "; Secure" : ""}`;

function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.get("cookie") ?? "").split(/;\s*/)) {
    const i = part.indexOf("=");
    if (part.slice(0, i) === name) return part.slice(i + 1);
  }
}

export const sessionCookie = (email: string) => cookie(SESSION_COOKIE, seal("panel", { email, exp: expiry(SESSION_S) }), SESSION_S);
export const clearSession = () => cookie(SESSION_COOKIE, "", 0);

/** Correo de la sesión vigente, o null. */
export function sessionEmail(value: string | undefined): string | null {
  const s = unseal<{ email: string; exp: number }>("panel", value);
  return s && isAllowed(s.email) ? s.email : null;
}

/** Para las rutas del panel: correo de quien entra, o la respuesta de rechazo. */
export async function requirePanel(req: Request): Promise<string | Response> {
  const blocked = await limited(req, "general");
  if (blocked) return blocked;
  // Un cambio solo puede venir de la propia página (además de SameSite=Lax).
  if (req.method !== "GET" && req.headers.get("origin") !== originOf(req) && req.headers.get("origin") !== new URL(req.url).origin) {
    return json({ error: "Solicitud inválida." }, 403);
  }
  return sessionEmail(readCookie(req, SESSION_COOKIE)) ?? json({ error: "Tu sesión terminó. Entra de nuevo." }, 401);
}

/* ------------------------------------------------------------------ */
/* Entrada con Google (OpenID Connect, código de autorización + PKCE)  */
/* ------------------------------------------------------------------ */

type Flow = { state: string; nonce: string; verifier: string; exp: number };
const redirectUri = (req: Request) => `${originOf(req)}/api/panel/callback`;

export function redirectTo(location: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(null, { status: 303, headers });
}

export function startLogin(req: Request): Response {
  const random = () => randomBytes(32).toString("base64url");
  const flow: Flow = { state: random(), nonce: random(), verifier: random(), exp: expiry(FLOW_S) };
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: redirectUri(req),
    response_type: "code",
    scope: "openid email",
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: createHash("sha256").update(flow.verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return redirectTo(url.toString(), [cookie(FLOW_COOKIE, seal("entrada", flow), FLOW_S)]);
}

export type IdClaims = { iss?: string; aud?: string; exp?: number; nonce?: string; email?: string; email_verified?: boolean | string };

/** Correo verificado del id_token, o null si no corresponde a este inicio de sesión. */
export function checkClaims(c: IdClaims, nonce: string, clientId: string): string | null {
  const ok =
    (c.iss === "https://accounts.google.com" || c.iss === "accounts.google.com") &&
    !!clientId &&
    c.aud === clientId &&
    (c.exp ?? 0) > Date.now() / 1000 &&
    c.nonce === nonce &&
    (c.email_verified === true || c.email_verified === "true");
  return ok && c.email ? c.email.toLowerCase() : null;
}

export async function finishLogin(req: Request): Promise<Response> {
  const home = `${originOf(req)}/panel`;
  const clearFlow = cookie(FLOW_COOKIE, "", 0);
  const fail = (why: string) => redirectTo(`${home}?error=${why}`, [clearFlow]);
  const params = new URL(req.url).searchParams;
  const flow = unseal<Flow>("entrada", readCookie(req, FLOW_COOKIE));
  const code = params.get("code");
  if (!flow || !code || !safeEqual(params.get("state") ?? "", flow.state)) return fail("entrada");

  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: redirectUri(req),
      grant_type: "authorization_code",
      code_verifier: flow.verifier,
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("[panel] Google rechazó la entrada:", res.status);
    return fail("entrada");
  }
  // El id_token llega directo de Google por HTTPS, así que basta con validar su contenido.
  const { id_token } = (await res.json()) as { id_token?: string };
  let claims: IdClaims;
  try {
    claims = JSON.parse(Buffer.from((id_token ?? "").split(".")[1] ?? "", "base64url").toString()) as IdClaims;
  } catch {
    return fail("entrada");
  }
  const email = checkClaims(claims, flow.nonce, clientId);
  if (!email) return fail("entrada");
  if (!isAllowed(email)) return fail("permiso");
  return redirectTo(home, [clearFlow, sessionCookie(email)]);
}
