# Tasks

## Active

- [ ] **[CRÍTICO] Sacar contraseñas del código fuente** - `PASSWORD = '1234'` y `ADMIN_PASSWORD = '1234'` están hardcodeados en `data.ts` y `page.tsx`. Mover a variables de entorno `.env.local`.

- [ ] **[CRÍTICO] La importación CSV no persiste nada** - El modal muestra "Importación exitosa" pero los datos no se guardan en ningún lado. Conectar a una base de datos o al menos a un estado global.

- [ ] **[CRÍTICO] "Marcar entrada" se pierde al recargar** - `manualVencidas` vive solo en React state. Al refrescar la página, todas las entradas registradas desaparecen. Necesita persistencia (API, DB o al menos `localStorage` como solución temporal).

- [ ] **Agregar usuarios guardia para los 3 barrios restantes** - `Country El Paraíso` (Pro, 89 residentes), `Barrio Los Pinos` y `Barrio Santa Rosa` no tienen usuario/guardia en `USUARIOS`. Solo existen admin1 y admin2.

- [ ] **Separar datos del código** - Todo (`BARRIOS_CLIENTES`, `USUARIOS`, autorizaciones) está hardcodeado en `data.ts`. Migrar a una base de datos real o a un backend/API.

- [ ] **El botón "Importar CSV" no debería estar en el panel del guardia** - `CsvImportModal` aparece en `GuardiaPanel`, pero es una función de administración. Moverlo al `SuperAdminPanel`.

- [ ] **SuperAdmin: poder ver el detalle de cada barrio** - Actualmente las cards de barrios son solo informativas. Agregar navegación para ver autorizaciones y residentes de cada barrio.

- [ ] **Agregar CRUD de autorizaciones** - No hay forma de crear, editar ni eliminar autorizaciones desde la UI. Todo está hardcodeado.

- [ ] **Refactorizar `page.tsx`** - El archivo tiene 794 líneas con 5 componentes mezclados. Separar en archivos: `LoginScreen.tsx`, `GuardiaPanel.tsx`, `SuperAdminPanel.tsx`, `CsvImportModal.tsx`.

- [ ] **Tokens de acceso fácilmente adivinables** - `TOKEN_MAP` usa `'1234'` y `'12345'`. Reemplazar por tokens seguros (UUID o similar) generados dinámicamente.

## Waiting On

## Someday

- [ ] **Notificaciones en tiempo real** - El guardia recibe actualizaciones cada 30 segundos por timer. Considerar WebSockets o polling más inteligente.
- [ ] **Búsqueda en SuperAdmin** - No hay forma de filtrar o buscar entre los barrios clientes.
- [ ] **Historial de entradas** - No hay registro histórico de quién entró, a qué hora, qué guardia lo registró.

## Done
