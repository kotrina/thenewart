# 1863: contexto del proyecto

Web cultural en español sobre la transición de la pintura figurativa a las vanguardias. Es un proyecto personal de Raúl, sin relación con su trabajo. Tiene dos caras a la vez:

1. **Un relato**: un pequeño cuento de la evolución del arte, contado con scroll narrativo.
2. **Una base de datos navegable** de obras y pintores, que Raúl irá ampliando con el tiempo.

Es pública, para compartir con todo el mundo. Habrá dominio propio y se desplegará en Vercel; todavía no hay ni dominio ni proyecto en Vercel.

## Decisiones tomadas

- **Nombre:** 1863, el año del Salón de los Rechazados, *Olympia* de Manet y *El nacimiento de Venus* de Cabanel.
- **Alcance cerrado:** solo esta época y esta transición. Arco de 1814 a 1917: Ingres y Delacroix como antecedentes, la abstracción (Malevich, 1915) como cierre del relato y dadá (Duchamp, 1917) como epílogo. No es un contenedor para otros temas.
- **Las 13 salas**, en orden: Antecedentes, Academicismo, Realismo y Barbizon, Manet, Impresionismo, Postimpresionismo, Simbolismo y nabis, Fauvismo, Expresionismo, Cubismo, Futurismo, Abstracción, Epílogo: dadá.
- **Contenido:** entran las 58 obras y los 42 pintores de `src/data/`. `destacada: true` marca las obras que protagonizan el recorrido; en el explorador aparecen todas.
- **Cómo se añaden obras:** Raúl lo pide en conversación y Claude redacta la ficha completa en los JSON. El repo es la fuente de verdad (la hoja de cálculo inicial ya no lo es).
- **Navegación:** Recorrido · Explorar · Colección.
- **Idioma:** todo en español.
- **Tono:** directo, sin tono jocoso.

## Diseño

- La portada (`src/pages/index.astro`) es la **propuesta B de Juice**: fondo granate oscuro, un "1863" gigante y capítulos con titular, rango de años y texto, separados por obras a pantalla completa con efecto de scroll narrativo.
- **No se reestiliza la portada por iniciativa propia.** Se cambia solo lo que Raúl pida. Las pantallas nuevas (sala, ficha de obra, explorador) se construyen con el mismo sistema visual: tipografías, colores, espaciados y componentes de la portada.
- Raúl quiere un diseño **visualmente muy potente**: el diseño es prioritario.
- La fecha debe tener mucha presencia, para que se perciba el paso del tiempo.
- Al pulsar una obra se abre una ficha ampliada; "Ver la sala" llevará a la página de cada movimiento (aún no existe).
- **Explorar** lleva a `/evolucion`, el mapa de la evolución de los estilos (salas, pintores clave e influencias, en `src/data/evolucion.json`). El muro de obras con filtros sigue pendiente.

## Textos de la historia

Los textos de cada capítulo de la portada los redactó Claude y Raúl los dio por buenos. Si se modifican, hay que comprobar cada dato histórico: fechas, autores, museos y anécdotas.

## Imágenes y derechos de autor

- En España, la obra de un autor pasa a dominio público 80 años después de su muerte si murió antes del 7-12-1987, y 70 años después en otro caso. `pintores.json` recoge `dominioPublico` y `libreDesde`.
- **Obras de dominio público:** imagen real en `public/obras/<slug>.jpg`, descargada de Wikimedia Commons. El origen de cada una está en `src/data/creditos-imagenes.json`.
- **Obras con derechos** (Matisse, Derain, Picasso, Braque, Balla, Duchamp): no se muestra la imagen. En su lugar va un marco (`.protected-frame`) con el año en que pasará a dominio público y un enlace a la ficha del museo.
- **Excepciones por decisión de Raúl:** *Mujer con sombrero* y *La alegría de vivir* de Matisse y *Charing Cross Bridge* de Derain (protegidas en España hasta 2035), *Dinamismo de un perro con correa* de Balla (hasta 2039), *Casas en L'Estaque* de Braque (hasta 2044) y *Les Demoiselles d'Avignon*, *Naturaleza muerta con silla de rejilla* y *Retrato de Ambroise Vollard* de Picasso (hasta 2054), y *Desnudo bajando una escalera n.º 2* y *La fuente* de Duchamp (hasta 2049; la de *La fuente* es la fotografía de Stieglitz de 1917) se muestran con imagen (`mostrarImagen: true` en `obras.json`), porque considera el proyecto educativo y personal. Se le advirtió del riesgo. No extender estas excepciones a otras obras sin que él lo pida.
- Wikimedia limita mucho las descargas seguidas: hay que descargar despacio, con un User-Agent identificable, y usar anchos de miniatura estándar (por ejemplo, 1280 px).
- `public/images/` contiene las imágenes provisionales que generó Juice. Hay que irlas retirando conforme se sustituyan por las obras reales.

## Pendiente

1. Las 48 obras de dominio público ya tienen imagen real. La *Sainte-Victoire* es la versión vertical de c. 1904–06 (colección Pearlman, Princeton), no la de Filadelfia.
2. Todas las obras tienen ya imagen; la portada no usa ningún `.protected-frame` (se mantiene el estilo por si hiciera falta volver a él).
3. Pulir la portada según lo que indique Raúl.
4. Construir la página de sala (una por movimiento) y la ficha de obra.
5. Más adelante: el explorador (muro con filtros por corriente, década, pintor y museo, además de línea temporal) y la colección personal de Raúl.
6. Crear el proyecto en Vercel y conectar el dominio cuando lo haya.

## Estructura

- `src/pages/index.astro`: portada.
- `src/pages/sala/[slug].astro`, `src/pages/obra/[slug].astro`, `src/pages/evolucion.astro`: sala, ficha de obra y mapa de evolución. Estilos comunes en `src/styles/interior.css`.
- Los textos de cada capítulo están en la portada y en `salas.json` (los usa la sala): al cambiarlos, hay que cambiar los dos.
- `src/data/salas.json`, `obras.json`, `pintores.json`: datos.
- `src/data/creditos-imagenes.json`: origen de cada imagen.
- `public/obras/`: imágenes reales de las obras.
- `public/images/`: imágenes provisionales de Juice.
- `src/scripts/ambiente.js`: ambiente sonoro de la portada (una escena por sala, con fundidos al hacer scroll). Parte de los sonidos se generan con Web Audio y el resto son grabaciones.
- `public/audio/`: grabaciones del ambiente sonoro (MP3 mono, de Wikimedia Commons). El origen y la licencia de cada una están en `src/data/creditos-audio.json`; las CC BY y CC BY-SA exigen citar al autor en la web.

## Comandos

```bash
npm install
npm run dev     # http://localhost:4321
npm run build
```
