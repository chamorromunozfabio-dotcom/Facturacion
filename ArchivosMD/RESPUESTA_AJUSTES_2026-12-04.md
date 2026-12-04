# Respuesta del backend: ajustes del 4 de diciembre de 2026

Todo lo de esta lista ya funciona. Errores, con el formato de siempre (`{"detail", "errores"}` en los 422).

## 1. `GET /estadisticas/resumen`: periodo

- **Sin `fecha_inicio` ni `fecha_fin`, o vacías (`?fecha_inicio=&fecha_fin=`):** todo el histórico. Ya no se toma el mes actual.
- **Con fechas:** el rango aplica a **todos** los bloques del resumen, no solo a `serie_temporal`.
- **Con una sola fecha:** `fecha_inicio` sola cubre desde ese día en adelante, y `fecha_fin` sola, hasta ese día. Antes se completaba con el mes.
- `periodo` trae las fechas que se cubrieron y un campo nuevo, `todo_el_historico`:

```json
{ "fecha_inicio": "2026-10-01", "fecha_fin": "2026-12-04", "todo_el_historico": true }
```

  Si no se pidieron fechas, `fecha_inicio` es el día de la primera factura y `fecha_fin` es hoy.
- `serie_temporal` sigue igual: va día por día hasta 62 días y mes por mes si el rango es más largo. Con todo el histórico normalmente va por mes.
- **`gobernanza`** (`empresas_activas`, `empresas_pendientes`, `clientes_globales`): cuenta lo registrado **hasta `fecha_fin`**, con el estado de hoy. Sin `fecha_fin`, cuenta todo. `volumen_facturas` sigue el rango, como antes.
- **Fecha mal escrita:** 422 `fecha_inicio: tiene un formato inválido`. Si `fecha_fin` es anterior a `fecha_inicio`, 422 como antes.
- **Nombres que no existen en el backend:** `plataforma`, `estados_facturas` y `facturacion` no son bloques de esta respuesta. Si los calculan en el front, ya pueden usar el mismo rango.

## 2. Campos y cálculos

1. **`ranking_empresas` (admin):** trae dos campos nuevos:
   - `total_facturado`: suma en $ del total con IVA de sus facturas `recibida`.
   - `completadas`: cuántas facturas `recibida` tiene.

   Las 10 que más facturaron, de mayor a menor `total_facturado`. `efectividad` no cambia (`firmada` + `recibida` sobre el total). La tabla `desglose_principal` ("Top Empresas por Volumen") sigue ordenada por cantidad de facturas.
2. **`ranking_bodegueros` (empresa):** nuevo `total_facturado`, solo de las facturas `recibida`. Va de mayor a menor por ese valor. `completadas` no cambia (`firmada` + `recibida`).
3. **`sucursales` (empresa):** nuevo `pendientes`, que cuenta las facturas `emitida`, `entregada` o `firmada`.
4. **`por_tipo` ("Productos más facturados"):** llega a **empresa y bodeguero** (antes solo a empresa). Solo cuenta facturas `recibida`, por producto. Cada fila es `{ nombre, cantidad, monto, porcentaje }`, de mayor a menor `monto`: los 5 primeros y `Otros`.
   - `nombre`: el tipo de la línea, o su descripción si no tiene tipo.
   - `monto`: suma en $ de esas líneas, con IVA.
   - `porcentaje`: sobre el monto total.
5. **`proveedores` (cliente):**
   - `aceptadas` y el campo nuevo `completadas` valen lo mismo: `firmada` + `recibida`.
   - Nuevo `conformidad` = `completadas / (completadas + rechazadas) * 100`, con 1 decimal (0.0 si no hay ninguna de las dos).

```json
{ "id": 11, "razon_social": "Distribuidora Andina S.A.S.", "nit": "900456789-3", "total_pedidos": 11,
  "aceptadas": 4, "completadas": 4, "rechazadas": 3, "conformidad": 57.1 }
```

## 3. Búsqueda y filtros

1. **`GET /facturas?q=`** busca en el número, el **nombre del cliente** y la **razón social de la empresa**. `q=Andina` encuentra todas las de Distribuidora Andina. `q=Juan` sigue dando 0 porque ningún cliente se llama Juan: hay "Juliana".
2. **Búsqueda normalizada** en `/facturas`, `/empresas`, `/usuarios`, `/bodegas`, `/tipos`, `/roles` y también `/permisos`:
   - No importan mayúsculas, tildes, puntos, guiones, comas, guion bajo, `/` ni espacios.
   - Ejemplos: `SAS` encuentra "S.A.S.", `carlos ramirez` encuentra "Carlos Ramírez", `fe0001` encuentra "FE-0001", `9004567893` encuentra el NIT "900456789-3".
   - Un `q` hecho solo de signos (`.-`) no filtra.
   - `/clientes/buscar` no cambió.
3. **`GET /facturas?estado=completada`** trae `firmada` + `recibida`. Sirve para todos los roles; el cliente lo pidió en especial. Un estado inválido da 422: `estado: debe ser emitida, entregada, firmada, rechazada, recibida o completada`.

## 4. Bodega del usuario

- `GET /me`, `/login` (en `user`), `GET /usuarios`, `GET /usuarios/{id}` y las demás respuestas de usuario traen el campo nuevo `bodega`:
  - `{ "id": 112, "nombre": "Bodega Andina Norte" }` si el usuario tiene una bodega a cargo.
  - `null` si no tiene.
  - Si tiene varias, la de menor `id`.
- **Datos de prueba:** se asignaron con la API (queda la auditoría):
  - **Carlos Ramírez** (152) en la **Bodega Andina Norte** (112).
  - **Diana López** (153) en la **Bodega Andina Sur** (113).
- **Siguen sin bodeguero**, por si alguien las desasignó a propósito:

  | Bodega | Bodeguero libre de la empresa |
  |---|---|
  | Caribeña (111) | Luis |
  | Valle Cali (114) y Valle Palmira (115) | Jorge Martínez, Paula Herrera |
  | Guayabal (116) e Itagüí (117) | Sebastián Ochoa, Valentina Muñoz |
  | Floridablanca (119) | Laura Quintero |
  | Frigorífico Acacías (125) | Daniela Guzmán |

  Si se quieren asignar, se hace con `PUT /bodegas/{id}` y `{"bodeguero_id": ...}`.
