# Edición de la propia empresa y ajustes de UI (30-11-2026)

Registro de los cambios hechos en el frontend y el pedido que queda para el backend.

---

## 1. La empresa se edita a sí misma y el admin también la edita

**Decisión:** los datos de contacto y representación de una empresa los editan **dos actores**:
- **La propia cuenta con rol `empresa`**, desde la vista "Mi empresa" (`/mi-empresa`), solo para su empresa.
- **El admin**, desde el **modal de detalle** (botón "Ver" → "Editar datos").

El **NIT y el estado no se editan** desde el frontend en ningún caso: son del backend. Todas las acciones del admin sobre una empresa (**Editar, Aprobar, Rechazar, Suspender, Reactivar y Eliminar**) viven **dentro del modal que abre "Ver"** (`EmpresaDetalleModal`); la fila de la tabla solo tiene el botón **Ver**.

### Nuevo en el frontend

| Pieza | Qué hace |
|---|---|
| `src/modules/empresas/views/MiEmpresaView.vue` | Perfil "Mi empresa" (rol `empresa`): tarjeta con NIT, representante, correo, teléfono, dirección, fecha de registro y estado; botón **Editar datos** que abre un `FormModal`. NIT y estado solo lectura. |
| `src/modules/empresas/composables/useMiEmpresa.js` | Carga `GET /empresas/{id}`, guarda con `PUT /empresas/{id}` y refleja la razón social nueva en la sesión (`auth.user.empresa`). Si el `GET` falla, muestra lo que trae la sesión y **deshabilita la edición** hasta que el backend exponga el endpoint. |
| `src/modules/empresas/views/EmpresasView.vue` | Admin: la fila solo muestra **Ver**; el modal de detalle concentra **Editar datos**, Aprobar, Rechazar, Suspender, Reactivar y Eliminar. La edición usa `FormModal` con los mismos campos que "Mi empresa". |
| `src/modules/empresas/components/EmpresaDetalleModal.vue` | Nuevo botón **"Editar datos"** (`emit('editar')`) junto a las acciones de estado. |
| `src/modules/empresas/composables/useEmpresas.js` | Nuevo estado de edición (`editOpen`, `editForm`, `editSaving`) y `guardarEdicion()` → `PUT /empresas/{id}` con actualización de la fila en el listado. |
| Ruta `/mi-empresa` | Solo rol `empresa`: `meta: { roles: ['empresa'] }` con guarda nueva en `router/index.js` (`to.meta.roles`). |
| Menú | Nuevo item **"Mi empresa"** con la regla `roles: ['empresa']` en `shared/config/navigation.js` (`visibleMenuFor` ahora respeta `item.roles`). El admin no lo ve. |

### Respuesta del backend (30-11-2026) — endpoints publicados

El backend publicó los dos endpoints y el módulo quedó **completamente funcional**:

1. **`GET /empresas/{id}`**: admin ve cualquier empresa; el rol `empresa` solo la suya (otra → 404). Responde 200 con la empresa completa (los mismos campos del listado).
2. **`PUT /empresas/{id}`**: admin edita cualquiera; rol `empresa` solo la suya (otra → 404). Sin permiso nuevo. Cuerpo con **los 5 campos obligatorios**:
   - `razon_social`: 1 a **100** caracteres (ojo: no 150, así está en la base).
   - `representante`: 1 a 100.
   - `correo`: formato válido, hasta 100. Es el correo de contacto: cambiarlo no cambia el correo de acceso de la cuenta.
   - `telefono`: solo números, de 7 a 15.
   - `direccion`: 1 a 200.
   - Si llega `nit`, `estado` o `motivo_rechazo` (incluso en null) → 422 por campo ("no se puede cambiar desde este formulario"). El frontend **no los envía**.
   - Correo repetido → 400 con `detail` claro (de empresa o de usuario).
   - Responde 200 con la empresa completa (el front actualiza la fila sin recargar).
3. El resto de `/empresas` (listar, crear, cambiar estado, eliminar) sigue siendo **solo del admin** (el rol empresa recibe 403).
4. Empresa no activa: su token ya da 403 antes de llegar a estos endpoints.

**Ajuste aplicado en el front:** `razon_social` pasó de máx. 150 a **máx. 100** en "Mi empresa" y en la edición del admin (los demás límites ya coincidían). Los formularios envían solo los 5 campos; NIT y estado nunca se mandan.

---

## 2. Otros ajustes de UI hechos en esta tanda

1. **Acciones dentro del modal** (Usuarios, Roles, Bodegas, Tipos y Bodegueros de empresa): la tabla ya **solo muestra Editar**; eliminar/desactivar se hacen en el pie del `FormModal`, con confirmación para el borrado. En **Empresas**, la fila solo muestra **Ver** y el modal de detalle concentra **Editar datos, Aprobar, Rechazar, Suspender, Reactivar y Eliminar**. En **Facturas**, la fila solo muestra **Ver y PDF**; el detalle concentra **Entregar, Aceptar, Rechazar, Recibir, Editar y Eliminar** según el estado y el permiso (el PDF queda en la fila a propósito). Elimina la redundancia de tenerlos en la fila.
2. **El admin no se puede editar** desde la UI: sin botón Editar en la fila del rol `admin` (Roles) ni en la del usuario con rol `admin` (Usuarios). En cascada tampoco se puede desactivar ni eliminar (ya protegido por backend con 400/403).
3. **Roles sin permisos al crear:** crear un rol no marca ningún permiso por defecto y solo llama a `PUT /roles/{id}/permisos` si el admin marcó alguno.
4. **Estadísticas enriquecidas** para admin, empresa y bodeguero con los datos que ya manda el backend:
   - Cinturón de **KPIs** (`FilaKpis.vue`, con resaltado ámbar en `alerta: true`).
   - Gráfica de barras CSS **completadas vs rechazadas** por día (`SerieActividad.vue`, desde `serie_temporal`).
   - Admin: panel "Indicadores de la red" (promedio de facturas por empresa, efectividad media, volumen del ranking).
   - Empresa: "Sucursal destacada", entregas completadas totales y tasa de conformidad derivadas de `sucursales`.
   - Bodeguero: ritmo diario del periodo (entregas/día) sobre `meta_turno`.
   - "Sin datos" ahora revisa **todos los bloques del perfil activo** (`generado_para`), no uno solo.
5. **Login y registro personalizados:** login con tema oscuro e inputs/botones HTML estáticos (sin Ionic); registro con tema claro teal. Ya no son idénticos.
6. **PDF con vista previa:** el botón PDF abre un modal con previsualización embebida; descargar es opcional desde el propio modal.
7. **Aceptar/Rechazar dentro del modal de detalle de factura** (además de los botones de la fila).

8. **Documento según su tipo:** en Usuarios y en el registro, `numero_documento` es **solo numérico con CC**; con NIT, CE o PA admite letras y números (sin símbolos). Si el tipo cambia, el valor ya escrito se re-limita a la regla nueva.
9. **Roles personalizados:** en **Tipos** ya no se les auto-asigna la primera bodega: ven **"Todas las bodegas"** en el filtro (como el admin) y los tipos nuevos arrancan como generales. En **Estadísticas** siguen recibiendo el panel del bodeguero (lo manda el backend), pero el badge y la descripción ahora son neutrales ("Visión consolidada", sin decir "tu bodega").

---

## 3. Estado de pruebas

- **74 archivos de test / 436 pruebas en verde** (`npm test`), `npm run build` correcto.
- Tests nuevos: `test/mi-empresa.test.js` (perfil de empresa), edición de empresa desde el detalle en `test/empresas-view.test.js`, `test/form-modal.test.js` (acciones dentro del modal), actualizaciones en `roles-view`, `usuarios-view`, `data-table`, `action-permissions`, `empresa-cascada-estado`, `role-views-icons`, `rol-empresa`, `estadisticas`, `login-modular`, `factura-view` y `crud-page`.
