# Registro de contexto y avance del proyecto

Este documento resume el stack, la forma de trabajo, las decisiones de negocio y lo implementado hasta la fecha (`2026-12-04`) para dar continuidad con cualquier otro agente.

## 1. Stack y arquitectura

- **Frontend:** `entrega-productos-front/` con **Vue 3.5 (`<script setup>`)**, **Pinia 4**, **`@lucide/vue`**, **CSS puro** (sin Tailwind, Vuetify ni PrimeVue) y **`chart.js` + `vue-chartjs`** para gráficas.
- **Arquitectura modular:**
  - `src/modules/*` (ej. `auth`, `catalogos`, `empresas`, `estadisticas`, `facturas`, `layout`, `permisos`).
  - `src/shared/*` (`api`, `assets`, `config`, `ui`, `utils`).
- **Pruebas:**
  - Unitarias: **Vitest 5** (`npm --prefix entrega-productos-front test`).
  - E2E: **Playwright** en la raíz (`npm run test:e2e`).

## 2. Cómo estamos trabajando y entorno actual

- **Backend conectado actualmente:** `entrega-productos-front/.env` tiene `VITE_USE_MOCKS=false`, `VITE_FACTURAS_MOCKS=false` y `VITE_BACKEND_URL=http://192.168.20.49:8000`.
- **Idioma y estilo:** responder siempre en **español**, manteniendo nombres de archivos, comandos e identificadores en su idioma original.
- **Reglas de negocio clave definidas con el usuario:**
  - **No se maneja stock ni inventario:** las estadísticas de productos se calculan únicamente sobre las **ventas reales en facturas** agrupadas por **categoría/tipo del catálogo** (`tipo_id` / `tipo_nombre`), nunca por descripciones libres de línea ni inventando stock.
  - **Estado `pendiente` (antes `entregada`):** el frontend muestra `pendiente` (con texto explicativo de espera de firma/confirmación) y mantiene compatibilidad bidireccional en `facturasApi.js`, `StatusBadge.vue`, `datosDemo.js` y `estadisticasApi.js` por si el backend aún usa `entregada`.
  - **Estado final de factura:** **`recibida`** es el estado final que cuenta como factura **completada / facturada** (no `firmada`).
  - **Estadísticas por rol sin contenido redundante:**
    - `admin` y `empresa` tienen 2 pestañas (**Resumen general** y **Facturas desglosadas** personalizada según su rol).
    - `bodeguero` y `cliente` tienen **vista única** enfocada solo en los datos que usan.
  - **Validación de fechas:**
    - En **Estadísticas**, por defecto no hay rango de fechas predeterminado (muestra todo el histórico), y no se permiten fechas posteriores al día actual (`:max="hoy"`).
    - En **Facturas a crédito**, `fecha_vencimiento` no permite fechas anteriores al día actual (`:min="fechaHoy"`).

## 3. Qué llevamos implementado

- **Módulo de Estadísticas (`src/modules/estadisticas/`):**
  - Todas las gráficas usan `chart.js` / `vue-chartjs` (`GraficoTortaEstados.vue`, `GraficoTortaUsuarios.vue`, `GraficoProductosBodega.vue`, `GraficoActividadMensual.vue`, `BarrasPorEstado.vue`) con plugin personalizado (`src/modules/estadisticas/utils/chartPlugins.js`) para mostrar totales en el centro y valores en la mitad de segmentos y barras.
  - **Admin (`DashboardAdmin.vue`):** tarjetas de **Total de usuarios** (con Activos / Desactivados), **Bodegas activas / totales**, **Empresas por estado**, **Total de facturas registradas**, **Ranking de empresas** (con scroll, ordenado por **Total facturado ($)** o **Completadas (no rechazadas)**) y gráfica **Usuarios por rol** (contando todos los roles, incluido `admin`).
  - **Empresa (`DashboardEmpresa.vue`):** tarjetas de **Bodegas**, **Bodegueros**, **Entregas completadas** y **Facturas**, **Rendimiento por bodega**, **Ranking de bodegueros**, **Categorías más facturadas** y actividad.
  - **Bodeguero (`DashboardBodeguero.vue`):** barra de **Facturas completadas** (en estado `recibida`), tarjetas operativas (**Listas para Despachar**, **Pendientes de firma**, **Rechazadas en mi Bodega**), **Categorías más facturadas**, **Bandeja de Incidencias** y actividad.
  - **Refresco en tiempo real:** `src/shared/utils/eventosPlataforma.js` (`notificarCambioPlataforma` / `suscribirCambioPlataforma`) conectado en facturas, empresas y catálogos CRUD, además de enriquecimiento en vivo en `estadisticasApi.js` (paginando con `limit: 100`).
  - **Filtros:** corregidos en `useEstadisticas.js`, `EstadisticasFiltros.vue` y `estadisticasApi.js` (sin opción `todas` duplicada, etiqueta `Estado de empresa` vs `Estado de factura`, y soporte de `empresa_id`, `bodega_id`, `bodeguero_id`, `estado` y fechas).
- **UI compartida y notificaciones:**
  - Botón **Desactivar / Activar** movido a la columna de acciones de `DataTable.vue` y `EmpresasView.vue`.
  - Inputs y selects uniformes a `40px` en `main.css`.
  - Campanita de notificaciones (`NotificacionesCampana.vue`) en `TopBar.vue` con badge numérico y cierre al hacer clic fuera / `Escape`.

## 4. Estado actual de pruebas y repositorio

- **Pruebas unitarias (`npm --prefix entrega-productos-front test`):** **75/75 archivos, 439/439 pruebas** pasando en la última ejecución completa previa a los últimos ajustes de UI (`test/estadisticas.test.js` verificado con **17/17** tras el último cambio).
- **Pruebas E2E (`npm run test:e2e`):** **15/15 escenarios** pasando en Playwright en la última corrida.
- **Git (`main`):** último push en `origin/main` en el commit `943b328`; existen cambios posteriores locales en estadísticas y este archivo listos para commit/push cuando se decida subirlos.
