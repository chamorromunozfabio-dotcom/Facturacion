# Qué utilizamos en el proyecto (`entrega-productos-front`)

Resumen en texto claro y corto: **para qué sirve**, **cómo se usó** y **en qué parte del proyecto**.

---

## 1. Conceptos de Vue que SÍ utilizamos

- **Componentes:** Sirven para dividir la interfaz en piezas reutilizables. Se usaron archivos `.vue` con `<script setup>`. Se aplicó en tablas, modales y vistas (`DataTable.vue`, `FormModal.vue`, `StatusBadge.vue`, `UserAvatarMenu.vue`, `DashboardAdmin.vue`).
- **Eventos:** Sirven para reaccionar a acciones del usuario. Se usaron `@click`, `@submit.prevent`, `@input`, `@change` y `@keydown`. Se aplicó en formularios, botones, filtros y cierre del menú (`LoginForm.vue`, `FormModal.vue`, `PerfilView.vue`, `UserAvatarMenu.vue`).
- **`v-bind`:** Sirve para pasar datos o atributos dinámicos a etiquetas y componentes. Se usó en su forma corta (`:disabled`, `:type`, `:value`, `:src`) y `v-bind="$attrs"`. Se aplicó en `BotonBase.vue`, `FormModal.vue`, `DataTable.vue` y `EstadisticasFiltros.vue`.
- **`v-model`:** Sirve para mantener sincronizado un campo con una variable reactiva. Se usó directo en inputs/selects y entre padre e hijo. Se aplicó en `FacturaLineas.vue`, `PerfilView.vue`, `EmpresasView.vue` y `TiposView.vue`.
- **Clases dinámicas:** Sirven para cambiar el diseño según un estado o alerta. Se usó `:class="{ ... }"` y clases construidas con el estado. Se aplicó en `StatusBadge.vue` (colores de estado), `TarjetaMetrica.vue` (alerta ámbar), `UserAvatarMenu.vue` y `EstadisticasFiltros.vue` (paso activo del rango de fechas).
- **Emits:** Sirven para que un componente hijo avise o envíe datos al padre. Se usó `defineEmits` y `emit(...)`. Se aplicó en `FormModal.vue`, `DataTable.vue`, `FacturaDetailModal.vue` y `EstadisticasFiltros.vue`.
- **Props:** Sirven para que un componente padre le envíe datos o configuración de solo lectura a un componente hijo. Funcionan declarando `defineProps({ ... })` en el hijo (con su tipo, si es `required` o `default`) y pasándolas como atributos desde el padre (`prop="texto"` o `:prop="variable"`). Se usaron prácticamente en todos los componentes hijos (`CrudPage.vue`, `DataTable.vue`, `FormModal.vue`, `StatusBadge.vue`, `AlertMessage.vue`, `TarjetaMetrica.vue`). Ejemplo real: `StatusBadge.vue` declara `defineProps({ estado: ... })` y `FacturasView.vue` le pasa `<StatusBadge :estado="value" />`; o `BodegasView.vue` le pasa `<CrudPage titulo="Bodegas" :rows="rows" :loading="loading" />`.
- **Slots:** Sirven para inyectar contenido HTML dentro de un componente envoltorio. Se usó `<slot />`. Se aplicó en `ModalBase.vue`, `BotonBase.vue` y `LayoutBase.vue`.
- **Named slots (slots con nombre):** Sirven para insertar contenido en zonas específicas de un componente. Se usó `<slot name="...">` y `#nombre`. Se aplicó en `MainLayout.vue` (`#sidebar`, `#topbar`), `CrudPage.vue` (`#filter`, `#form-extra`) y `DataTable.vue` (`#cell-*`, `#actions`).
- **`computed`:** Sirve para calcular valores que se actualizan solos cuando cambian sus dependencias. Se usó `computed(() => ...)`. Se aplicó en permisos (`authStore.js`), validaciones (`PerfilView.vue`), preview de totales (`FacturaForm.vue`) y vista por rol (`EstadisticasView.vue`).
- **`watch`:** Sirve para ejecutar código cuando cambia una variable específica. Se usó `watch(fuente, callback)`. Se aplicó en búsqueda con debounce (`useEmpresas.js`), cambio de bodega (`useFacturaForm.js`), recarga de estadísticas (`useEstadisticas.js`) y sincronización de formularios (`FormModal.vue`, `PerfilView.vue`).
- **Formularios:** Sirven para capturar y validar datos antes de enviarlos. Se usó `<form @submit.prevent>` con validaciones en vivo, bloqueo de teclas y botón deshabilitado si faltan datos. Se aplicó en `LoginForm.vue`, `RegisterView.vue`, `FormModal.vue`, `FacturaForm.vue` y `PerfilView.vue`.
- **Vue Router:** Sirve para manejar las pantallas por URL sin recargar la página. Se usaron rutas modulares y el guard `router.beforeEach` para validar sesión, permisos y roles. Se aplicó en `src/router/index.js` y `src/modules/*/routes/*Routes.js`.
- **Router Links:** Sirven para navegar entre rutas desde la plantilla HTML. Se usó `<RouterLink :to="...">`. Se aplicó en `LoginForm.vue` (ir a registro), `RegisterView.vue` (ir a login) y `SidebarMenu.vue` (menú lateral).
- **Pinia:** Sirve para guardar el estado global compartido entre toda la app. Se usó `defineStore('auth', ...)` para token, usuario, rol, empresa y permisos. Se aplicó en `src/modules/auth/store/authStore.js`.
- **Navegación programática:** Sirve para cambiar de pantalla desde JavaScript tras una acción. Se usó `router.push(...)`. Se aplicó al iniciar sesión (`useLogin.js`), cerrar sesión o ir al perfil (`UserAvatarMenu.vue`) y botones de acción (`DashboardAdmin.vue`, `DashboardBodeguero.vue`).
- **Lifecycle hooks:** Sirven para ejecutar código cuando un componente nace o se destruye. Se usó `onMounted` (cargar datos iniciales y eventos globales) y `onUnmounted` (limpiar timers y listeners de `Escape`/clic fuera). Se aplicó en `useCrud.js`, `useEmpresas.js`, `useEstadisticas.js`, `UserAvatarMenu.vue`, `EstadisticasFiltros.vue` y `PerfilView.vue`.

---

## 2. Conceptos que NO utilizamos (y qué usamos en su lugar)

- **`watchEffect`:** No se usó; siempre usamos `watch` explícito para controlar exactamente qué variable dispara cada efecto.
- **Pinia Persisted State:** No se usó el plugin; la sesión (`token`, `refreshToken`, `user`) se guarda manualmente en `localStorage` (web) o `Preferences` (móvil) desde `src/modules/auth/config/almacenSesion.js`.
- **Rutas paramétricas (`/facturas/:id`):** No se usaron (solo `/:pathMatch(.*)*` para página no encontrada); los detalles de facturas y empresas se abren en modales o usando `?id=`.
- **`fetch` nativo:** No se usó; todas las peticiones HTTP se hacen con **Axios**.

---

## 3. Librerías y herramientas que utilizamos

- **Vue (`3.5`):** Framework principal de la interfaz reactiva con Composition API y `<script setup>`. Se usó en todas las vistas y componentes de `src/`.
- **Vue Router (`5.3`):** Maneja las rutas de la SPA y bloquea accesos no autorizados en `src/router/index.js`.
- **Pinia (`4.0`):** Manejador de estado global para la sesión y permisos en `useAuthStore`.
- **Axios (`1.21`):** Cliente HTTP para consumir la API REST del backend. Se configuró en `src/shared/api/clienteHttp.js` con interceptores que envían el token JWT y renuevan el `refresh_token` automático ante un `401`.
- **`@lucide/vue` (`1.75`):** Librería de íconos SVG ligeros (lápiz, ojo de contraseña, calendario, basura, trofeo, usuario, etc.). Se usó en toda la UI (`TopBar`, `UserAvatarMenu`, `SidebarMenu`, `DataTable`, `PerfilView`, `Estadisticas`).
- **Capacitor (`8.6`) e Ionic Vue (`9.0`):** Empaquetan el mismo frontend como app móvil Android (`@capacitor/filesystem`, `@capacitor/preferences`, `@capacitor/share`, `@ionic/vue`). Se usan en `LayoutBase.vue`, `BotonBase.vue`, `ModalBase.vue`, `almacenSesion.js` y `pdfNativo.js` (para abrir PDFs y guardar sesión en el celular).
- **Vite (`8.2`):** Empaquetador y servidor de desarrollo rápido con proxy `/api` hacia el backend (`vite.config.js`).
- **Vitest (`5.1`) + `@vue/test-utils` + `jsdom`:** Suite de pruebas unitarias y de componentes para validar vistas, formularios, permisos y mocks sin levantar navegador (`npm test` en `entrega-productos-front/test/`).

---

## 4. Componentes padres y componentes hijos

En Vue, el **componente padre** controla el estado y pasa datos por `props` (y escucha eventos con `@evento`), mientras el **componente hijo** solo renderiza su parte y avisa al padre con `emit`. Algunos componentes cumplen ambos roles según el nivel.

- **Raíz (`App.vue`):** Padre principal de la app; envuelve las rutas con `IonApp` (en móvil) y `RouterView` para renderizar cada vista hija.
- **Vistas de Catálogos (`TiposView.vue`, `BodegasView.vue`, `UsuariosView.vue`, `RolesView.vue`, `BodeguerosEmpresaCrud.vue`):** Actúan como padres de `CrudPage.vue`.
- **`CrudPage.vue` (padre e hijo a la vez):** Es hijo de las vistas anteriores, y a su vez es padre de `AlertMessage.vue`, `DataTable.vue`, `FormModal.vue` y `ConfirmDelete.vue`.
- **Facturas (`FacturasView.vue`):** Padre de `FacturaFiltros.vue`, `FacturaForm.vue`, `FacturaDetailModal.vue`, `FacturaFirmaModal.vue`, `FacturaPdfModal.vue`, `FacturaRechazoModal.vue`, `DataTable.vue`, `ConfirmDelete.vue`, `StatusBadge.vue`, `AlertMessage.vue`, `EmpresaSelect.vue` y `LimpiarFiltrosBtn.vue`.
- **Estadísticas (`EstadisticasView.vue`):** Padre de `EstadisticasFiltros.vue`, `AlertMessage.vue` y los dashboards hijos según rol (`DashboardAdmin.vue`, `DashboardEmpresa.vue`, `DashboardBodeguero.vue`, `DashboardCliente.vue`). A su vez, `EstadisticasFiltros.vue` es padre de `BotonBase.vue`, `InputNativo.vue` y `LimpiarFiltrosBtn.vue`.
- **Perfil (`PerfilView.vue`):** Padre de `AlertMessage.vue` y `StatusBadge.vue`.
- **Componentes hoja (hijos puros reutilizables):** `AlertMessage.vue`, `StatusBadge.vue`, `BotonBase.vue`, `InputNativo.vue`, `LimpiarFiltrosBtn.vue`, `DataTable.vue`, `FormModal.vue`, `ConfirmDelete.vue`, `ModalBase.vue` y `TarjetaMetrica.vue`.
