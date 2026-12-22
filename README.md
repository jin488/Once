# Valoración de plantillas

Web personal para cargar la plantilla de un club, valorar a los jugadores tras un partido y ver las medias a lo largo de la temporada.

## Cómo arrancarla

```bash
npm install
npm run dev
```

Abre **http://localhost:5173**. El puerto está fijo: si estuviera ocupado, Vite avisa en vez de abrir otro (los datos del navegador se guardan por dirección, así que otro puerto significaría ver la web vacía). Abre siempre la misma dirección y el mismo navegador.

## Dónde está cada cosa

| Archivo | Para qué sirve |
| --- | --- |
| `src/config.js` | Nombre de la marca, formaciones, posiciones y colores por defecto |
| `src/store.jsx` | Todo el estado (clubes, partidos, pizarra) y las acciones |
| `src/storage.js` | Guardado en el navegador (IndexedDB) y respaldo en archivo |
| `src/pizarra.js` | Qué pasa al mover jugadores: intercambiar, reemplazar, entrar y salir del campo |
| `src/exportar.js` | Genera la imagen PNG de una pizarra o de un partido guardado |
| `src/datos.js` | Estructura de los datos guardados, versión y migraciones |
| `src/formaciones.js` | Reglas para crear formaciones propias |
| `src/stats.js` | Cálculo de medias y ranking |
| `src/utils.js` | Funciones sueltas (formaciones, temporada, compresión de fotos) |
| `src/pages/` | Las pantallas: Home, Clubes, NuevaPlantilla, Anteriores, Comparar |
| `src/components/` | Pizarra (campo + banquillo), barra del club, foto editable, ventanas Agregar jugador, Agregar DT y Formaciones |
| `src/styles.css` | Todos los estilos (los colores están arriba en `:root`) |

## Datos

Se guardan en el navegador de este dispositivo. Usa **Respaldo → Descargar respaldo** de vez en cuando; ese archivo también sirve para pasar los datos a otro dispositivo o a un amigo.

## Guardado automático

Los cambios frecuentes (escribir, mover jugadores) se guardan tras una pausa de medio segundo, y todo lo demás al instante; también al ocultar o cerrar la pestaña. La cabecera muestra si está "Guardado" y avisa si algo falla. La pausa se cambia en `ESPERA_GUARDADO_MS` (`src/config.js`).

## En el móvil

Para probarla en tu teléfono con `npm run dev`, abre el servidor para tu red con `npm run dev -- --host` y entra desde el teléfono (en la misma wifi) a la dirección «Network» que muestra la consola. Si prefieres mirarla en el ordenador: en Chrome, F12 y el icono del móvil (modo dispositivo). Todo lo de pantallas pequeñas está al final de `src/styles.css`, en el bloque «Móvil y tableta».

## Publicar en internet (GitHub + Cloudflare Pages)

Es gratis y se hace una sola vez; después, cada cambio se publica solo.

**1. Subir el proyecto a GitHub**
1. En github.com crea un repositorio **vacío** (puede ser privado), por ejemplo `plantillas-valoraciones`. No marques «Add a README».
2. En la carpeta del proyecto, en la terminal (cambia `TU_USUARIO`):
```
git init
git add .
git commit -m "Primera versión"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/plantillas-valoraciones.git
git push -u origin main
```
(`node_modules` y `dist` no se suben: ya están excluidos en `.gitignore`. Sí se sube `package-lock.json`, que es lo que garantiza que se instalen las mismas versiones que en tu equipo.)

**2. Conectarlo a Cloudflare Pages**
1. En dash.cloudflare.com: *Workers & Pages* → *Create* → *Pages* → *Connect to Git*, y elige el repositorio. (Los nombres exactos del menú pueden cambiar un poco.)
2. *Build command*: `npm run build` · *Build output directory*: `dist`. (La versión de Node ya se indica en el archivo `.node-version`.)
3. *Save and Deploy*. En un par de minutos te da una dirección del tipo `https://plantillas-valoraciones.pages.dev`.

**3. Llevarte tus datos**
Los datos se guardan **en el navegador y por dirección**: la web publicada empieza vacía. Para pasarlos: en la web del ordenador (`localhost:5173`) *Respaldo → Descargar respaldo*, y en la web publicada *Respaldo → Importar respaldo*. Lo mismo sirve para pasarlos al teléfono.

**Actualizar la web después de un cambio:**
```
git add .
git commit -m "Descripción del cambio"
git push
```

Tres cosas que conviene saber: (1) el teléfono y el ordenador **no se sincronizan solos**, cada navegador tiene sus propios datos (se pasan con el respaldo); (2) quien tenga la dirección puede abrir la web, pero verá solo sus propios datos, nunca los tuyos; (3) la web pide a los buscadores que no la indexen (`robots.txt` y la etiqueta `noindex`).

### Si el repositorio ya existe

Descomprime el zip nuevo **encima** de la carpeta del proyecto (que sea la carpeta del repositorio, la que tiene `.git`) y revisa qué cambió:
```
git status
git add .
git commit -m "Móvil, pantalla de error y preparación para publicar"
git push
```
Si `git status` muestra `node_modules` como pendiente de subir, falta el `.gitignore` (viene en el zip). Si ya se subió antes a GitHub, se saca con `git rm -r --cached node_modules` y otro commit. El archivo `src/components/Campo.jsx`, si lo tienes, ya no se usa: puedes borrarlo.

### Opción B: publicar solo con GitHub (GitHub Pages, sin cuenta de Cloudflare)

Gratis para repositorios **públicos** (con un repositorio privado hace falta un plan de pago de GitHub; en ese caso usa Cloudflare Pages).
1. En la carpeta del proyecto, mueve el archivo preparado a su sitio:
```
mkdir -p .github/workflows
mv extras/github-pages/publicar.yml .github/workflows/publicar.yml
```
2. En GitHub: tu repositorio → *Settings* → *Pages* → *Build and deployment* → *Source*: **GitHub Actions**.
3. `git add .`, `git commit -m "Publicar en GitHub Pages"` y `git push`. En la pestaña *Actions* verás cómo se compila y publica.
4. La web queda en `https://TU_USUARIO.github.io/NOMBRE_DEL_REPOSITORIO/`.

## Compilar para publicar

```
npm run build      # genera la carpeta dist/ con la web lista para publicar
npm run preview    # la muestra en http://localhost:4173 para probarla antes de subirla
```

Si `npm run build` muestra algún error, copia el texto completo del mensaje. La carpeta `dist/` es lo que se sube al servidor; no hace falta subir `node_modules`. Cuidado: los datos del navegador son por dirección, así que en otra dirección (otro puerto o dominio) la web empieza vacía; para llevarte tus datos usa **Respaldo → Descargar respaldo** e **Importar respaldo**.

## Si algo falla

Si una pantalla falla, la web muestra una pantalla de error que permite descargar un respaldo de tus datos (incluido lo último que escribiste), volver al inicio o recargar. El ícono de la pestaña vive en `public/`.

## Respaldo

La web avisa si pasaron 14 días sin descargar un respaldo (el número se cambia en `DIAS_AVISO_RESPALDO`, en `src/config.js`). Los datos guardados llevan un número de versión (`VERSION` en `src/store.jsx`) para poder migrarlos si algún día cambia el formato o la base de datos.

El detalle de cada cambio está en `CHANGELOG.md`.
