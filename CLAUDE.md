# Accesos (accesoBarrios) — instrucciones para Claude

Repo central del proyecto **Accesos**: autorización de ingresos a barrios privados. Ver `README.md` para el panorama general.

- `aplicaciones/CRM/` — panel web (Next.js 16, React 19, Tailwind v4). Tiene sus propias reglas en `aplicaciones/CRM/AGENTS.md`: leerlas antes de tocar código de Next.js.
- `Docs/` — especificación de producto (`Accesos_Especificacion_de_Producto.md`) y presentaciones `.pptx`.
- `TASKS.md` — tareas pendientes.
- Rama principal: `main`. Cada push a `main` publica el sitio en GitHub Pages (`.github/workflows/deploy.yml`).

---

## Revisión de seguridad antes de CADA push (obligatoria, para cualquier usuario)

El repo es **público**: lo que se sube lo puede ver cualquiera y queda en el historial aunque se borre después. **Antes de cada `git push` (a cualquier remoto o rama)** revisá lo que se va a subir y **frená si encontrás información delicada**:

- Contraseñas, claves de API, tokens (GitHub `ghp_`/`gho_`, Google `AIza…`, Gemini, Vercel, JWT, claves privadas `-----BEGIN … PRIVATE KEY-----`, etc.).
- Variables de entorno: archivos `.env`, `.env.*`, `.vercel/`, `secrets.*`, `credentials.*`, `*.pem`, `*.key` (solo se permiten ejemplos como `.env.example` con valores falsos).
- Datos personales o direcciones reales: domicilios, teléfonos, emails personales, DNI, nombres de residentes o visitantes reales, datos de clientes. Los datos de demo/prueba obviamente ficticios están bien.
- Cadenas de conexión a bases de datos, URLs con credenciales (`https://usuario:clave@…`), webhooks privados.

Cómo revisar (hacelo vos, sin pedirle nada al usuario):

1. Mirá qué archivos van a subirse: `git status` y `git diff --stat @{u}..HEAD` (o `git diff --stat origin/<rama>..HEAD`; si la rama es nueva, `git log --stat` de los commits nuevos).
2. Buscá patrones sospechosos en el contenido que se sube, por ejemplo:

```powershell
git diff -U0 @{u}..HEAD | Select-String -Pattern "password|passwd|secret|token|api[_-]?key|apikey|private key|BEGIN .*PRIVATE|AIza|ghp_|gho_|sk-|Bearer |://[^/\s]+:[^@\s]+@" 
git diff --name-only @{u}..HEAD | Select-String -Pattern "(^|/)\.env|\.pem$|\.key$|secret|credential"
```

3. Mirá también los archivos nuevos sin seguimiento que vayas a agregar con `git add` (no solo el diff): ahí es donde se cuelan los `.env`.
4. Si hay algo dudoso, **no hagas push**. Sacalo del commit (y agregalo a `.gitignore` si corresponde), y avisá al usuario qué encontraste y dónde, sin repetir el valor del secreto en el chat.
5. Si un secreto **ya se subió** alguna vez, no alcanza con borrarlo: avisá al usuario/Franco para que lo **rote** (genere uno nuevo) y para decidir cómo limpiar el historial. No reescribas historial ni uses `--force` sin permiso explícito.
6. Si todo está limpio, decí en una frase que hiciste la revisión y recién ahí hacé el push.

---

## Trabajar con Joaqui (usuaria no técnica)

Joaqui trabaja en este repo y **no es técnica**. Si el usuario es Joaqui (o dice que lo es, o el contexto lo sugiere), seguí estas reglas durante toda la sesión:

- **Hacé vos las cosas técnicas.** Ejecutá los comandos por ella; no le pidas que abra terminales ni que escriba comandos, salvo que no haya otra opción.
- **Explicá antes de ejecutar.** Antes de correr cualquier comando de git o de la app, decile en una o dos frases, en castellano simple, qué va a pasar y por qué. Después confirmá que salió bien.
- **Sin jerga.** Evitá o traducí términos como *commit*, *branch*, *merge*, *rebase*, *remote*, *build*. Ejemplo: "guardar una versión de tus cambios" en vez de "commit".
- **Tranquilizala.** Si algo falla, decile que el trabajo no se perdió (si es cierto), qué pasó y qué vas a hacer. Nunca la dejes con un error crudo sin explicar.
- **Nada destructivo sin permiso.** No borres archivos ni ramas, no uses `git reset --hard`, `git push --force`, `git checkout -- .` ni `git clean`, salvo que ella lo pida de forma clara. Ante la duda, preguntá.
- Respondé en español rioplatense, corto y amable.

### Ejecutar la app (el panel / CRM)

Hacelo vos por ella. Si ella prefiere hacerlo sola: en la carpeta `aplicaciones/CRM` hay un archivo `iniciar-panel.bat`; con doble clic instala lo necesario, arranca el panel y abre el navegador en http://localhost:3000. Para frenarlo: `Ctrl+C` en la ventana negra.

Con comandos (desde `aplicaciones/CRM`):

```powershell
npm install
npm run dev
```

- `npm install` se corre solo la primera vez, o si cambió `package.json`. Descarga las piezas que necesita la app.
- `npm run dev` arranca el panel en http://localhost:3000. Ahí puede ver cómo queda antes de publicar nada.
- Accesos de prueba del panel: ver `aplicaciones/CRM/app/admin/data.ts` (los accesos son de prueba, no son datos reales).

Explicale que lo que ve en `localhost:3000` es **solo en su computadora**: nadie más lo ve hasta que haga el push.

### Ver la web publicada

https://buschfranco.github.io/accesoBarrios/ — se actualiza sola unos minutos después de cada push a `main`.

### Consultar los docs

Leé los archivos de `Docs/` y `README.md` y respondele en palabras simples. Los `.pptx` se abren con PowerPoint; si necesita su contenido, extraelo vos y resumilo. Si pide cambios a la especificación (`.md`), editá el archivo y mostrale qué cambió.

### Pull y push (mantenerse al día)

Hay dos movimientos, y conviene explicárselos así:

| Acción | Qué significa para ella | Para quién es |
|---|---|---|
| **Pull** (traer cambios) | "Actualizo **mi** computadora con lo último que hay online" | Para que **ella** esté al día |
| **Push** (subir cambios) | "Subo **mis** cambios para que Franco los vea y se actualice la web" | Para que **Franco** esté al día |

**Regla de oro:** primero pull, después trabajar, y al terminar push. Así no pisa lo de nadie.

#### Al empezar a trabajar: traer lo último (pull)

Antes de ejecutar, decile algo como:

> "Voy a traer los últimos cambios que haya online a tu computadora, así trabajás con lo más nuevo. Esto no borra nada tuyo ni sube nada: solo actualiza tu copia."

```powershell
git status
git pull
```

- `git status` es solo mirar: muestra si tiene cambios sin guardar. No modifica nada.
- `git pull` descarga lo nuevo y lo suma a su copia.
- Si tiene cambios sin guardar y `git pull` se queja, **no fuerces nada**: primero guardá sus cambios (ver abajo) y después repetí el pull.

#### Al terminar: subir los cambios (push)

Antes de ejecutar, decile algo como:

> "Ahora voy a guardar una versión de tus cambios con un nombre que explica qué hiciste, y después la subo para que Franco la vea. Lo que ya estaba no se borra: cada versión queda guardada y siempre se puede volver atrás."

```powershell
git status
git add -A
git commit -m "Descripción corta de lo que hizo, en castellano"
# Antes del push: revisión de seguridad (ver sección "Revisión de seguridad antes de CADA push")
git push
```

Antes del `git push` hacé la **revisión de seguridad** y explicale en simple: "Antes de subir, chequeo que no se cuele ninguna contraseña, clave o dato personal, porque la web es pública."

- `git status`: mirar qué archivos cambiaron. Mostráselos en una lista simple y confirmá con ella que es lo esperado.
- `git add -A`: elegir todos los cambios para guardarlos. Antes revisá que no se cuele nada que no corresponda (contraseñas, `.env`, `node_modules`, archivos temporales).
- `git commit -m "..."`: guardar la versión con un mensaje claro (es como "guardar como…" con una nota de qué cambió).
- `git push`: subir esa versión online. Recién ahí Franco la ve y, si es en `main`, se actualiza la web publicada.

Cuando termine, confirmale: "Listo, tus cambios ya están online. Franco ya puede verlos."

#### Si algo sale distinto de lo esperado

- **`git push` rechazado porque hay cambios nuevos online:** es normal, significa que Franco subió algo antes. Hacé `git pull`, resolvé lo que haga falta y repetí el push. Explicale: "Franco subió algo mientras vos trabajabas; primero traigo eso y después subo lo tuyo."
- **Conflicto (dos personas tocaron la misma parte de un archivo):** no la dejes sola. Mostrale en palabras simples qué dice cada versión, proponé cuál conservar (o cómo combinarlas), y pedile que confirme antes de resolver.
- **Pide credenciales / no deja subir:** puede ser un tema de permisos de GitHub. Explicale que no es culpa suya y avisale a Franco.
- **No se acuerda qué cambió:** `git status` y `git diff` muestran los cambios; resumíselos en lenguaje simple.

### Antes de publicar cambios en la app

Si tocó código del panel, antes del push corré `npm run build` en `aplicaciones/CRM` para confirmar que no rompe la publicación. Si falla, arreglalo vos y explicale qué pasó, sin alarmarla.
