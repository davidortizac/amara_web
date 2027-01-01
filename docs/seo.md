# Estrategia de SEO de AMARA

**Objetivo:** que quien busque un facial, un masaje o un tratamiento corporal en la ciudad de AMARA encuentre la página y reserve.

## 1. Base técnica (en el código)

- Título y descripción propios por página. Cada servicio combina su nombre con la forma en que la gente lo busca (`searchName` en `src/content/services.ts`).
- URL canónica por página, `sitemap.xml` y `robots.txt`.
- Datos estructurados (`src/lib/seo.ts`): negocio, servicios con precio, ruta de navegación y preguntas frecuentes.
- Imagen para compartir en redes y WhatsApp.

## 2. Búsqueda local (lo de mayor impacto)

- [ ] Definir ciudad y barrio o zona que se pueden publicar. Hoy la web solo dice "Colombia".
- [ ] Crear el Perfil de Empresa en Google, con el mismo nombre, teléfono y horario de la web.
- [ ] Con la ciudad: agregarla a títulos, portada, pie de página y datos estructurados.
- [ ] Pedir una reseña en Google después de cada cita, sin ofrecer nada a cambio.

## 3. Medición

- [ ] Verificar el dominio en Google Search Console y enviar `https://amaraspa.com.co/sitemap.xml`.
- [ ] Revisar cada mes búsquedas, páginas con más clics y errores. Las visitas están en Cloudflare Web Analytics.

## 4. Contenido

- [x] Guía de cuidado facial (`/cuidados`).
- [ ] Guías de aromaterapia, parejas y corporal.
- [ ] Fotos propias del spa y de los rituales.
- [ ] Enlace a la web en la biografía de Instagram.

## Búsquedas por página

Hipótesis de partida, sin datos de volumen: se ajustan con Search Console.

| Página | Búsqueda principal |
| --- | --- |
| Inicio | spa en [ciudad] |
| Servicios | precios de spa, faciales y masajes en [ciudad] |
| Ritual purificación profunda | limpieza facial profunda |
| Ritual Porcelana | microagujas faciales |
| Ritual herbolario | masaje con pindas |
| Rituales en pareja | masaje en pareja |
| Silueta definida | cavitación y radiofrecuencia |
| Piel de Seda | tratamiento para piel de naranja |
| Escultura Total | moldeo corporal |
| Guía de cuidado | cuidados después de una limpieza facial |

## Reglas

- No prometer resultados médicos ni estéticos en títulos o descripciones.
- No publicar reseñas inventadas ni repetir palabras clave sin sentido.
- Si cambia la dirección de una página, redirigir la anterior (`next.config.ts`).
