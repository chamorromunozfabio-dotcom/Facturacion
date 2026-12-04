# Solicitud de ajustes al Backend (Estadísticas, Facturas, Búsquedas y Bodegueros)

Fecha: 2026-12-04  
Entorno revisado: `http://192.168.20.49:8000`

---

## 1. `GET /estadisticas/resumen` — Periodo por defecto (sin filtro de fechas)

- **Comportamiento actual observado:** cuando `GET /estadisticas/resumen` se consulta sin `fecha_inicio` ni `fecha_fin`, el backend filtra por defecto por el mes calendario actual (ej. `2026-12-01` a `2026-12-31`, `125` facturas), mientras que el frontend calcula sobre todo el histórico (`761` facturas) cuando no hay fechas seleccionadas.
- **Cambio requerido:** cuando `fecha_inicio` y `fecha_fin` no se envíen (o vengan vacíos), devolver todas las secciones del resumen (`kpis`, `gobernanza`, `plataforma`, `salud_ciclo`, `estados_facturas`, `facturacion`, `serie_temporal`, `ranking_empresas`, `sucursales`, `ranking_bodegueros`, `por_tipo`, `proveedores`, `ultimos_movimientos`, `incidencias_recientes`) calculadas sobre **todo el histórico disponible**.
- Cuando sí lleguen `fecha_inicio` y `fecha_fin`, aplicar el rango de fechas a **todas** las secciones anteriores (no solo a `serie_temporal`).

---

## 2. Campos y cálculos en `GET /estadisticas/resumen`

1. **`ranking_empresas` (Admin):**
   - Incluir `total_facturado` (suma en `$` únicamente de facturas en estado `recibida`) y `completadas` (conteo de `recibida`).
   - Ordenar de mayor a menor por `total_facturado`.
2. **`ranking_bodegueros` (Empresa):**
   - Incluir `total_facturado` calculado **únicamente** con las facturas completadas/vendidas (`estado = 'recibida'`).
   - Ordenar de mayor a menor por `total_facturado`.
3. **`sucursales` (Empresa):**
   - Incluir el campo `pendientes` con el conteo de facturas cuyo estado sea diferente de `recibida` y `rechazada` (`emitida`, `pendiente`/`entregada`, `firmada`).
4. **`por_tipo` (Empresa y Bodeguero — "Productos más facturados"):**
   - Calcular sobre los **productos individuales** (`detalle.descripcion` / `tipo_nombre`) de las facturas en estado `recibida`, devolviendo `{ nombre, cantidad, monto, porcentaje }` ordenado de mayor a menor por `monto`.
5. **`proveedores` (Cliente — Directorio de Empresas Proveedoras):**
   - Considerar `aceptadas` / `completadas` como la suma de `firmada + recibida` para el cliente.
   - La conformidad del proveedor se calcula sobre completadas y rechazadas: `completadas / (completadas + rechazadas) * 100`.

---

## 3. Buscador y filtros en `GET /facturas` (y catálogos)

- **Comportamiento actual observado:** `GET /facturas?q=Andina` y `GET /facturas?q=Juan` devuelven `total: 0` porque `q` solo busca por número de factura (`FE-...`).
- **Cambios requeridos:**
  1. En `GET /facturas`, hacer que `q` busque también por **nombre de cliente** (`cliente_nombre`) y **nombre de empresa** (`empresa_nombre` / `razon_social`), además de `numero`.
  2. Normalizar las búsquedas (`q`) en `/facturas` y catálogos (`/empresas`, `/usuarios`, `/bodegas`, `/tipos`, `/roles`) para que ignoren mayúsculas/minúsculas, tildes/acentos y signos de puntuación como puntos o guiones (por ejemplo `"SAS"` / `"S.A.S."`, `"carlos ramirez"` / `"Carlos Ramírez"`, `"fe0001"` / `"FE-0001"`).
  3. Soportar en `GET /facturas` el filtro `estado=completada` (o permitir filtrar `firmada` + `recibida` agrupadas) para el rol `cliente`.

---

## 4. `/me` y asignación de bodega para `bodeguero`

- Incluir en la respuesta de `GET /me` (y `/login` / `/usuarios/{id}`) el objeto `bodega: { id, nombre }` (o `bodega_id` y `bodega_nombre`) cuando el usuario tenga una bodega asignada.
- **Dato faltante en BD de pruebas:** el usuario **Carlos Ramírez** (`id: 152`, `carlos.ramirez@demo-entrega.com`, `empresa_id: 11`) no tiene bodega asignada porque las bodegas `112` (*Bodega Andina Norte*) y `113` (*Bodega Andina Sur*) tienen `bodeguero_id: null`, por lo que al entrar a `/tipos` no recibe bodega ni productos. Se recomienda asignar los bodegueros correspondientes en `bodegas.bodeguero_id`.
