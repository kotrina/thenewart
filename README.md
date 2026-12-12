# 1863

Web cultural sobre la transición de la pintura figurativa a las vanguardias (c. 1848–1918), con dadá como epílogo. Es un relato por 13 salas y, a la vez, una base de datos navegable de obras y pintores.

## Estructura

- `src/pages/index.astro`: portada (diseño base; no reestilizar).
- `src/data/salas.json`: las 13 salas en orden.
- `src/data/obras.json`: 58 obras. `destacada` marca las esenciales del recorrido. `dominioPublico: false` significa que la imagen no se muestra y se enlaza al museo.
- `src/data/pintores.json`: 42 pintores. `libreDesde` indica el año en que su obra pasa a dominio público en España.
- `public/images/`: imágenes provisionales del diseño, que se sustituirán por las obras reales.

## Desarrollo

```bash
npm install
npm run dev
npm run build
```

Se despliega en Vercel como sitio estático de Astro, sin configuración adicional.
