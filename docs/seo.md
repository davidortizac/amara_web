# Estrategia de SEO de AMARA

**Objetivo:** que quien busque un facial, un masaje o un tratamiento corporal en Medellín encuentre la página y reserve.

## 1. Base técnica (en el código)

- Título y descripción propios por página. Cada servicio combina su nombre con la forma en que la gente lo busca (`searchName` en `src/content/services.ts`).
- URL canónica por página, `sitemap.xml` y `robots.txt`.
- Datos estructurados (`src/lib/seo.ts`): negocio, servicios con precio, ruta de navegación y preguntas frecuentes.
- Imagen para compartir en redes y WhatsApp.

## 2. Búsqueda local (lo de mayor impacto)

- [x] Ciudad: Medellín. La dirección exacta no se publica.
- [ ] Barrio o sector (`area` en `src/content/business.ts`).
- [ ] Crear el Perfil de Empresa en Google, con el mismo nombre, teléfono y horario de la web.
- [x] Ciudad en títulos, portada, pie de página y datos estructurados.
- [ ] Nombre del perfil: solo "AMARA Spa". Google no permite añadir palabras clave.
- [ ] Mismo nombre, teléfono y dirección en Google, Apple Maps, Bing Places, Facebook e Instagram.
- [ ] Pedir una reseña en Google después de cada cita, sin ofrecer nada a cambio.

## 3. Medición

- [ ] Verificar el dominio en Google Search Console y enviar `https://amaraspa.com.co/sitemap.xml`.
- [ ] Revisar cada mes búsquedas, páginas con más clics y errores. Las visitas están en Cloudflare Web Analytics.

## 4. Contenido

- [x] Guía de cuidado facial (`/cuidados`).
- [x] Guía de cuidado corporal: masajes, drenaje y moldeo (`/cuidados/corporal`).
- [ ] Fotos propias del spa y de los rituales.
- [ ] Enlace a la web en la biografía de Instagram.

Una guía al mes, en este orden: cómo elegir tu facial, masaje con pindas, plan en pareja en Medellín, moldeo corporal. Cada guía enlaza a su servicio y se convierte en publicaciones.

## 5. Orden de trabajo

| Plazo | Qué |
| --- | --- |
| Semana 1 | Ciudad en la web, Perfil de Empresa, Search Console |
| Semanas 2 a 4 | Primeras 5 a 10 reseñas, fotos propias, biografía de Instagram |
| Mes 2 | Dos guías nuevas y alianzas locales con enlace |
| Mes 3 | Ajustar títulos con las búsquedas reales y mejorar las páginas con impresiones y pocos clics |

## Búsquedas por página

Hipótesis de partida, sin datos de volumen: se ajustan con Search Console.

| Página | Búsqueda principal |
| --- | --- |
| Inicio | spa en Medellín |
| Servicios | precios de spa, faciales y masajes en Medellín |
| Ritual purificación profunda | limpieza facial profunda |
| Ritual Porcelana | facial para la textura de la piel |
| Ritual herbolario | masaje con pindas |
| Rituales en pareja | masaje en pareja |
| Silueta definida | cavitación y radiofrecuencia |
| Piel de Seda | tratamiento para piel de naranja |
| Escultura Total | moldeo corporal |
| Guía facial | cuidados después de una limpieza facial |
| Guía corporal | cuidados después de cavitación y radiofrecuencia |

## Reglas

- No prometer resultados médicos ni estéticos en títulos o descripciones.
- No publicar reseñas inventadas ni repetir palabras clave sin sentido.
- Si cambia la dirección de una página, redirigir la anterior (`next.config.ts`).
