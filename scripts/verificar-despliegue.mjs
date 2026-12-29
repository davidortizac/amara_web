/**
 * Impide publicar un Worker compilado con variables locales. OpenNext incrusta
 * .env.local y .dev.vars en el paquete: claves, calendario de prueba, etc.
 */
const FILE = new URL("../.open-next/cloudflare/next-env.mjs", import.meta.url);
const envs = await import(FILE.href).catch(() => {
  console.error("No hay compilación en .open-next. Ejecuta primero: npx opennextjs-cloudflare build");
  process.exit(1);
});

const found = new Set();
for (const env of Object.values(envs)) {
  for (const [name, value] of Object.entries(env ?? {})) {
    if (value && !name.startsWith("NEXT_PUBLIC_")) found.add(name);
    // Claves de prueba de Turnstile: aprueban a cualquiera.
    if (name === "NEXT_PUBLIC_TURNSTILE_SITE_KEY" && /^[123]x0{10}/.test(value)) found.add(name);
  }
}

if (found.size) {
  console.error(`Despliegue detenido: la compilación incluye variables locales (${[...found].join(", ")}).`);
  console.error("Compila en una copia limpia, sin .env.local ni .dev.vars, y define los valores como secretos del Worker.");
  process.exit(1);
}
console.log("Compilación limpia: no incluye variables locales.");
