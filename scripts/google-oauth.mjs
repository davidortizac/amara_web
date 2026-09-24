#!/usr/bin/env node
/**
 * Obtiene el GOOGLE_REFRESH_TOKEN de la cuenta del propietario.
 *
 * Uso:
 *   GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... node scripts/google-oauth.mjs
 *
 * 1. Abre la URL que se imprime, inicia sesión con la cuenta dueña del calendario y acepta.
 * 2. El script recibe el código en http://localhost:5173/callback y muestra el refresh token.
 * El cliente OAuth debe tener http://localhost:5173/callback como URI de redirección autorizado.
 */
import http from "node:http";

const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error("Define GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET antes de ejecutar el script.");
  process.exit(1);
}

const PORT = 5173;
const redirectUri = `http://localhost:${PORT}/callback`;
const scope = "https://www.googleapis.com/auth/calendar.events";

const authUrl =
  "https://accounts.google.com/o/oauth2/v2/auth?" +
  new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope,
    access_type: "offline",
    prompt: "consent",
  });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", redirectUri);
  if (url.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }
  const code = url.searchParams.get("code");
  if (!code) {
    res.writeHead(400).end("Falta el parámetro code");
    return;
  }
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  const json = await tokenRes.json();
  if (!json.refresh_token) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" }).end("No se recibió refresh token. Revisa la consola.");
    console.error(json);
  } else {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }).end("Listo. Ya puedes cerrar esta pestaña y volver a la terminal.");
    console.log("\nGOOGLE_REFRESH_TOKEN=" + json.refresh_token + "\n");
    console.log("Guárdalo como variable de entorno (no lo compartas ni lo subas al repositorio).");
  }
  server.close();
});

server.listen(PORT, () => {
  console.log("Abre esta URL en el navegador e inicia sesión con la cuenta del propietario:\n");
  console.log(authUrl + "\n");
});
