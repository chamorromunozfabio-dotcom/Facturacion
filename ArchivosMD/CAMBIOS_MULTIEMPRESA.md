# Cambios del proyecto multiempresa (tareas 1 a 13)

Fecha: 25 de noviembre de 2026.

| Tarea | Qué es | Estado en git |
|---|---|---|
| T1 a T6 | Modelo, rol empresa, registro, login, módulo empresas y flujo completo | En `main` (`1f9a9d7`) |
| T7 | Aislamiento por empresa | Sin commit |
| T8 | Creación con `empresa_id` | Sin commit |
| T9 | Búsqueda de clientes | Sin commit |
| T10 | Facturas: numeración, campos y motivo de rechazo | Sin commit |
| T11 | Verificación final | Sin commit |
| T12 | Correcciones de seguridad | Sin commit |
| T13 | Estadísticas por rol (especificación del frontend) | Sin commit |

**Pendiente para publicar:** hacer commit y aplicar la migración 008 a la base real (sección «Despliegue»).

---

## T1. Modelo de datos multiempresa

- Tabla `empresas`, con los estados `pendiente`, `activa`, `rechazada` y `suspendida`, y NIT único sin contar el dígito de verificación.
- Columna `empresa_id` (puede ser `null`) en `usuarios`, `bodegas`, `tipos` y `ordenes`.
- Migración `005_empresas.sql` (solo estructura) y `006_backfill_empresas.py` (asigna empresa a los datos viejos; por defecto solo simula).

## T2. Rol `empresa`

- Rol `empresa` con 20 permisos: tipos, bodegas, usuarios, facturas (sin aceptar ni rechazar) y estadísticas. Lo crea `007_rol_empresa.py`, que se puede repetir.
- Bloqueos 403 aunque le asignen el permiso: gestionar permisos y roles, y aceptar o rechazar facturas. Todo `/empresas` es solo del admin.

## T3. Registro público: `POST /register`

- `tipo: "cliente"` queda activo. `tipo: "empresa"` crea la empresa `pendiente` y su usuario.
- Todo en una transacción: o se guarda completo o no queda nada. Los repetidos dan 400 (correo, documento o NIT).
- El rol, el estado y los permisos los decide el servidor.

## T4. Login y `/me`

- Traen `user.empresa` (`id`, `razon_social`, `estado`) o `null`.
- Si la empresa no está activa: 403 en `/login`, `/refresh` y cualquier petición con un token ya emitido.

## T5. Módulo `/empresas` (solo admin)

- `GET /empresas` con búsqueda, filtro por estado, paginación y totales.
- `PATCH /empresas/{id}/estado` con las transiciones permitidas. Para rechazar, `motivo_rechazo` de 10 a 255 caracteres.

## T6. Flujo completo

- Prueba de punta a punta contra un servidor real: registro, aprobación, rechazo, login y suspensión.

---

## T7. Aislamiento por empresa

La regla está en un solo archivo: `app/core/alcance.py`. La empresa siempre sale del usuario del token.

| Rol | Ve y modifica |
|---|---|
| admin | Todo. Puede filtrar con `?empresa_id=` |
| empresa | Lo de su empresa. De usuarios, solo sus bodegueros |
| bodeguero | Sus bodegas, los tipos de ellas y las facturas que creó |
| cliente | Sus facturas, de cualquier empresa |

- Se aplica a usuarios, bodegas, tipos, facturas y estadísticas, en los listados y en cada endpoint por id.
- Lo ajeno responde **404**, igual que lo que no existe. En tipos responde 403, como ya lo hacía.
- No se puede usar lo de otra empresa al crear o editar (400).
- Una prueba falla si alguien agrega un endpoint y no revisa su aislamiento.

## T8. Creación con `empresa_id`

- **Admin:** al crear bodegueros, usuarios empresa o bodegas, `empresa_id` es obligatorio.

| Se envía | Respuesta |
|---|---|
| Nada o `null` | 422 `es obligatorio` |
| `"1"`, `"abc"`, `true`, `[1]` | 422 `debe ser un número` |
| `1.5` | 422 `debe ser un número entero` |
| Un id que no existe | 422 `la empresa indicada no existe` |
| Una empresa no activa | 400 `La empresa indicada no está activa` |

- **Empresa y bodeguero:** se asigna la del token. El `empresa_id` del body se ignora, aunque llegue mal escrito.
- **Clientes, admins y roles personalizados:** no pertenecen a una empresa, así que no se les pide.
- Si el admin indica un bodeguero, debe ser de la misma empresa de la bodega (400).

## T9. Búsqueda de clientes

- `GET /clientes/buscar?q=&page=&limit=`, en el módulo nuevo `app/modulos/clientes`.
- `q` obligatorio, de mínimo 5 caracteres sin contar los espacios de los lados (422).
- Busca por nombre, documento y correo, solo clientes activos. Cada fila trae `id`, `nombre`, `tipo_documento` y `numero_documento`.
- Permiso `facturas_create`. Los clientes no pertenecen a ninguna empresa, así que todos los que facturan encuentran a los mismos.
- Los comodines de SQL (`%`, `_`) se buscan como texto: no sirven para listar a todos.
- `/facturas/clientes` sigue igual, marcado como *deprecated*.

## T10. Facturas

- **Numeración por empresa:** cada una tiene su `FE-0001`. Las facturas sin empresa siguen su propia serie.
- **Sin duplicados:** un contador por empresa (`consecutivos_factura`) se bloquea hasta guardar la factura, y un índice único en la base rechaza los repetidos.
- Un número usado no se repite, aunque la factura se elimine.
- Si el admin pasa una factura a la bodega de otra empresa, recibe el siguiente número de esa empresa.
- El listado y el detalle traen `empresa_id` y `empresa_nombre`.
- Para rechazar, `motivo_rechazo` es obligatorio, de 10 a 255 caracteres. `motivo` ya no se acepta.
- Migración `008_numeracion_por_empresa.sql`. El backfill 006 avisa y no guarda nada si los números chocan.

## T11. Verificación final

- 22 pruebas de aislamiento entre dos empresas creadas por la API, en ambos sentidos.
- 33 pruebas de lo que faltaba del contrato: el permiso de cada endpoint, el bloqueo total de una empresa no activa, los clientes de una empresa suspendida, las acciones según el estado de la factura, los límites del registro y los campos de solo números.
- Migraciones ensayadas en tres copias de los datos: sin cambios en lo que ya existía (con el backfill, solo cambia `empresa_id`) y sin errores 500.

## T12. Correcciones de seguridad

Huecos anteriores, encontrados en la T11:

1. **Refresh token:** servía como token de acceso durante 7 días. Ahora da 401 fuera de `POST /refresh`. Las sesiones abiertas no se caen.
2. **Volverse admin:** un usuario sin empresa con `usuarios_create` o `usuarios_edit` podía crear un admin o cambiarle la contraseña. Ahora solo el admin puede:
   - modificar o eliminar a un admin;
   - dar los roles `admin` y `empresa`;
   - renombrar los roles `admin`, `bodeguero`, `empresa` y `cliente` (era un segundo camino).
3. **Cambio de rol:** al editar, un cliente podía pasar a bodeguero o empresa y quedar sin empresa. Ahora el admin debe enviar `empresa_id`. Si pasa a admin o cliente, queda sin empresa; en los demás casos la conserva.

## T13. Estadísticas por rol

`GET /estadisticas/resumen` con la especificación del frontend: un panel por rol, todos con la misma forma.

| Rol | KPIs | Tabla | Filtros |
|---|---|---|---|
| admin | Empresas activas y pendientes, clientes, tasa de entrega | Top 10 empresas | `empresa_id`, `estado` (de la empresa) |
| empresa | Total, pendientes, tasa de aceptación y de rechazo | Rendimiento por bodega | `bodega_id`, `bodeguero_id`, `tipo_id` |
| bodeguero | Por despachar, sin firma, completadas, rechazadas | Actividad por tipo | `tipo_id`, `estado` |
| cliente | Por firmar, aceptadas, rechazadas, proveedoras | Resumen por empresa | `empresa_id`, `estado` |

- Además trae `filtros_disponibles`, `serie_temporal` y `alertas_detalle`.
- Los cálculos se hacen en MySQL. Los filtros que no son del rol se ignoran; una empresa con una bodega ajena recibe 403.
- Se corrigió un error 500 con `hasta=9999-12-31`.
- `tarjetas`, `series`, `desde` y `hasta` siguen funcionando, en desuso.
- El detalle para el front y las diferencias con su especificación están en `RESPUESTA_ESTADISTICAS_POR_ROL.md`.

---

## Endpoints nuevos o que cambiaron

| Endpoint | Cambio |
|---|---|
| `POST /register` | Nuevo (T3) |
| `GET /empresas`, `PATCH /empresas/{id}/estado` | Nuevos (T5) |
| `GET /clientes/buscar` | Nuevo (T9) |
| `POST /login`, `GET /me` | Traen `empresa` (T4) |
| `GET /usuarios`, `/bodegas`, `/tipos`, `/facturas` | Filtran por empresa; el admin puede usar `?empresa_id=` (T7) |
| `POST /usuarios`, `POST /bodegas` | `empresa_id` (T8) |
| `PUT /usuarios/{id}` | `empresa_id` al cambiar a un rol con empresa (T12) |
| `GET /facturas`, `GET /facturas/{id}` | `empresa_id`, `empresa_nombre` y numeración por empresa (T10) |
| `POST /facturas/{id}/rechazar` | `motivo_rechazo` (T10) |
| `GET /estadisticas/resumen` | Panel por rol y filtros (T13) |
| `GET /facturas/clientes` | En desuso (T9) |

## Migraciones

| Archivo | Qué hace | Base real |
|---|---|---|
| `005_empresas.sql` | Tabla `empresas` y `empresa_id` | Aplicada |
| `006_backfill_empresas.py` | Asigna empresa a los datos viejos (opcional) | No aplicada |
| `007_rol_empresa.py` | Rol `empresa` | Aplicada |
| `008_numeracion_por_empresa.sql` | Numeración por empresa | **Pendiente** |

## Pruebas

- Última corrida completa, hasta la T12: **282 en verde y 1 omitida** (lee el contrato, que ya no está en el repo).
- T13: sus 50 pruebas pasaron. La suite completa con la T13 se estaba corriendo al escribir este documento.
- De T8 a T12 se rompió la lógica a propósito en una copia (43 casos) y las pruebas detectaron todos.

## Despliegue

1. Hacer commit y push.
2. Detener el servidor.
3. Respaldo:
   ```powershell
   & C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysqldump.exe -u root --single-transaction --result-file=respaldos\respaldo_antes_de_008.sql entrega_productos
   ```
4. En otro equipo: `git pull`. Luego, las dependencias:
   ```powershell
   .\venv\Scripts\python.exe -m pip install -r requirements.txt
   ```
5. Migración. Si la base no tiene la 005, se corre antes de la misma forma:
   ```powershell
   Get-Content migraciones\008_numeracion_por_empresa.sql | & C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysql.exe -u root entrega_productos
   ```
6. Backfill: se recomienda **no** aplicarlo. El contrato dice que los datos actuales quedan sin empresa.
7. Rol empresa (se puede repetir). No usar `seed.py` en producción, porque crea usuarios con contraseñas públicas:
   ```powershell
   .\venv\Scripts\python.exe migraciones\007_rol_empresa.py
   ```
8. Arrancar sin `--reload`:
   ```powershell
   .\venv\Scripts\python.exe -m uvicorn app.config.main:app --host 0.0.0.0 --port 8000
   ```
9. Comprobar que la primera factura de una empresa sale como `FE-0001` y avisar al front.

Si algo falla: detener el servidor y restaurar el respaldo junto con el código anterior.

## Diferencias con el contrato

| Contrato | Quedó | Motivo |
|---|---|---|
| `empresa_id` que no existe: 400 | 422 | Lo pidió la T8 |
| Aceptar `motivo` durante la transición | Solo `motivo_rechazo` | Lo pidió la T10 |
| La factura sale con la razón social y el NIT de su empresa | Todas salen con el mismo emisor | Pendiente: ninguna tarea lo pidió |

## Pendientes

- **Emisor por empresa:** dos empresas pueden emitir `FE-0001` con el mismo NIT. Conviene que sea lo próximo.
- **Refresh token usado:** sigue sirviendo hasta vencer (7 días). Anularlo necesita una tabla.
- **Permisos propios:** quien tenga `usuarios_edit` puede darse otros permisos, aunque no llega a admin.
- **Bodegueros antiguos sin empresa:** el admin no puede crearles bodegas nuevas; ellos sí pueden crear las suyas.
- **Retirar cuando el front confirme:** `/facturas/clientes`, y en estadísticas `tarjetas`, `series`, `desde` y `hasta`.
- **No se ha probado desde el frontend.**
