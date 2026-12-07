# Registro de contexto y avance del proyecto

Este documento resume el stack, la forma de trabajo, las decisiones de negocio y el estado actual implementado (`2026-12-07`) para dar continuidad con cualquier otro agente.

## 1. Stack y arquitectura

- **Frontend:** `entrega-productos-front/` con **Vue 3.5 (`<script setup>`)**, **Pinia 4**, **`@lucide/vue`**, **CSS puro** (sin Tailwind, Vuetify ni PrimeVue) y **`chart.js` + `vue-chartjs`** para gráficas.
- **App móvil:** `Movil/` con **Capacitor** (ver `Movil/README.md` y `ArchivosMD/PLAN_MOVIL.md`).
- **Arquitectura modular:**
  - `src/modules/*`: `auth`, `catalogos`, `empresas`, `estadisticas`, `facturas`, `layout`, `permisos`.
  - `src/shared/*`: `api`, `assets`, `config`, `ui`, `utils` (incluye `normalizarBusqueda.js` y `eventosPlataforma.js`).
  - Referencia de arquitectura verificada por tests: `entrega-productos-front/src/ARQUITECTURA.md`.
- **Pruebas:**
  - Unitarias: **Vitest 5** (`npm --prefix entrega-productos-front test`).
  - E2E: **Playwright** en la raíz (`npm run test:e2e`).

## 2. Entorno y reglas de negocio vigentes

- **Backend conectado:** `entrega-productos-front/.env` apunta a `VITE_BACKEND_URL=http://192.168.20.49:8000` (`VITE_USE_MOCKS=false`, `VITE_FACTURAS_MOCKS=false`).
- **Idioma y estilo:** responder siempre en **español**, manteniendo nombres de archivos, comandos e identificadores en su idioma original.
- **Estados de factura y etiquetas por rol (`formatoFacturas.js`, `StatusBadge.vue`):**
  - El backend maneja `emitida`, `pendiente` (y compatibilidad con `entregada`), `firmada`, `recibida` y `rechazada`.
  - **Admin, Empresa y Bodeguero** ven: **Emitida**, **Pendiente**, **Firmada** (lista para recibir en bodega), **Rechazada** y **Completada** (`recibida`).
  - **Cliente** solo ve y filtra por: **Pendiente** (`pendiente`/`entregada`), **Rechazada** (`rechazada`) y **Completada** (agrupa `firmada` + `recibida`). `GET /facturas?estado=completada` es soportado directamente por el backend.
  - **`recibida`** es el estado final de venta completada para facturación (`total_facturado`) y estadísticas comerciales.
- **Búsquedas normalizadas (`normalizarBusqueda.js`, `crudApi.js`, `facturasApi.js`, backend):**
  - Las búsquedas (`q`) ignoran mayúsculas/minúsculas, tildes/acentos, puntos, guiones y espacios extra.
  - En **Facturas**, `GET /facturas?q=` busca por número, cliente y empresa.
- **Validación de fechas:**
  - En **Estadísticas**, sin fechas seleccionadas muestra **todo el histórico** (`todo_el_historico: true` en backend), y no permite fechas posteriores a hoy (`:max="hoy"`).
  - En **Facturas a crédito**, `fecha_vencimiento` no permite fechas anteriores a hoy (`:min="fechaHoy"`).

## 3. Módulos y funcionalidades implementadas

- **Cuenta y Catálogos:**
  - **Mi perfil (`PerfilView.vue` / `authStore.js`):** en *Datos de cuenta* se muestra **Empresa** y **Bodega** (`user.bodega` desde `/me` o consultado en `/bodegas` para `bodeguero`).
  - **Tipos (`TiposView.vue`):** muestra la columna **Bodega** (`bodega_nombre`) también al `bodeguero` y avisa si el usuario aún no tiene una bodega asignada.
- **Estadísticas (`src/modules/estadisticas/`):**
  - Refresco automático en tiempo real cada **30 segundos** (cuando la pestaña está visible), al cambiar de pestaña/foco y mediante `eventosPlataforma.js`.
  - Filtros: rango de fechas, **Empresa proveedora** (cliente) y **Bodega** (empresa). Se eliminaron filtros redundantes (`bodeguero_id`, `tipo_id`, `estado` en dashboard). Al filtrar por **Bodega** se actualizan tarjetas, `sucursales`, `ranking_bodegueros`, `por_tipo` y `serie_temporal`.
  - **Admin (`DashboardAdmin.vue`):** tarjetas de plataforma, **Ranking de empresas** ordenado por `total_facturado` (facturas `recibida`) o `completadas`, gráfica **Usuarios por rol** y **Entregas completadas vs rechazadas**.
  - **Empresa (`DashboardEmpresa.vue`):** **Rendimiento por bodega** (solo **Completadas** y **Pendientes** —todo estado distinto de `recibida` y `rechazada`— con porcentaje `completadas / total_bodega * 100`), **Productos más facturados** en **gráfico de barras horizontales** (`GraficoProductosBodega.vue` con `tipo="bar"`), **Ranking de bodegueros** mostrando únicamente `total_facturado` (solo `recibida`) y actividad.
  - **Bodeguero (`DashboardBodeguero.vue`):** progreso de **Facturas completadas**, cola operativa, **Productos más facturados** (dona por producto individual), **Bandeja de Incidencias** y actividad.
  - **Cliente (`DashboardCliente.vue`):** banner de pendientes por firmar, **Directorio de Empresas Proveedoras** en **2 filas con scroll horizontal**, mostrando **Completados**, **Rechazados** y porcentaje de conformidad (`completadas / (completadas + rechazadas) * 100`), gráfica **Tus facturas por estado** con solo `Pendiente`, `Completada` y `Rechazada`, y **Últimos 5 Movimientos**.
- **UI compartida y notificaciones:**
  - Botón **Desactivar / Activar** en columna de acciones de `DataTable.vue` y `EmpresasView.vue`.
  - Campanita de notificaciones (`NotificacionesCampana.vue`) en `TopBar.vue`.

## 4. Documentación conservada en el repositorio

- `ArchivosMD/CONTEXTO_TRABAJO.md` (este registro actualizado).
- `ArchivosMD/PLAN_MOVIL.md` (referenciado por `test/ios-setup.test.js`).
- `indicaciones/info-proyecto.md` (referenciado por `test/ios-setup.test.js`).
- `entrega-productos-front/src/ARQUITECTURA.md` (referenciado por varios tests modulares).
- `entrega-productos-front/README.md`, `entrega-productos-front/test/README.md`, `Movil/README.md`, `Movil/ios/App/CapApp-SPM/README.md`, `Utilizamos.md`.
