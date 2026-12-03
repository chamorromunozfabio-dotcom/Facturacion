# Activar y desactivar, y borrar empresas

Dos cambios del backend (26/11/2026):

1. Usuarios, roles, bodegas y tipos tienen ahora un endpoint para activar y desactivar: `PATCH /{id}/estado`.
2. `DELETE /empresas/{id}` también borra empresas con datos: se va con todos sus usuarios, bodegas y tipos. Solo se niega si tiene facturas.

Todo exige `Authorization: Bearer <token>`. Los errores tienen la forma de siempre: `{"detail": "texto"}`, y en los 422 además `errores`.

---

## 1. Activar y desactivar

### Endpoints

| Endpoint | Permiso |
|---|---|
| `PATCH /usuarios/{id}/estado` | `usuarios_edit` |
| `PATCH /roles/{id}/estado` | `roles_edit` |
| `PATCH /bodegas/{id}/estado` | `bodegas_edit` |
| `PATCH /tipos/{id}/estado` | `tipos_edit` |

El rol `admin` siempre tiene acceso.

### Petición y respuesta

```http
PATCH /bodegas/7/estado
Content-Type: application/json

{"estado": false}
```

- `{"estado": false}` desactiva y `{"estado": true}` activa.
- Responde **200** con el registro completo, igual que el `GET /{id}`, con su nuevo `estado`.
- Repetir el mismo estado no es error: responde 200.
- Solo cambia `estado`: los demás datos quedan igual. El servidor guarda quién hizo el cambio en `actualizado_por`.

**El `PUT` de edición sigue aceptando `estado`.** Lo que ya funciona no se rompe; el `PATCH` es una forma más directa.

### Errores comunes a los cuatro

| Código | Cuándo | Respuesta |
|---|---|---|
| 422 | Falta `estado` | `{"errores": {"estado": "es obligatorio"}}` |
| 422 | `estado` no es `true` ni `false` del JSON: `"true"`, `"false"`, `1`, `0`, `null`, `"si"` | `{"errores": {"estado": "debe ser true o false"}}` |
| 422 | El id de la ruta no es un número | `{"errores": {"rol_id": "tiene un formato inválido"}}` |
| 403 | No tiene el permiso de editar del módulo | `{"detail": "No tiene permiso para esta acción"}` |
| 404 | No existe, o es de otra empresa | `{"detail": "Bodega no encontrada"}` (según el módulo) |

En tipos, un tipo de otra bodega responde **403**, igual que al editarlo.

### Qué pasa al desactivar

| Módulo | Al desactivar | Reglas propias |
|---|---|---|
| **Usuarios** | No puede iniciar sesión (401 en `/login`) y su token deja de funcionar (401 en cualquier petición). Al reactivarlo vuelve a entrar con su misma contraseña. | Nadie puede desactivarse a sí mismo: 400 `No puede desactivar su propio usuario`. Solo el `admin` puede desactivar a otro admin (403). |
| **Roles** | No se puede asignar al crear o editar usuarios: 400 `El rol indicado no está activo`. Los usuarios que ya lo tienen siguen igual. | Los roles base (`admin`, `empresa`, `bodeguero`, `cliente`) **no se pueden desactivar**: 400 `Los roles base (admin, empresa, bodeguero y cliente) no se pueden desactivar`. Lo mismo con el `PUT`. El rol `empresa` no entra a este módulo (403). |
| **Bodegas** | No se pueden crear facturas en ella: 400 `La bodega indicada no existe, está inactiva o no le pertenece`. Sus facturas y sus tipos no cambian. | — |
| **Tipos** | Pensado para un **producto sin stock**: no se puede agregar a facturas (400 `Uno o más tipos están inactivos`) hasta que se reactive. | Las facturas que ya lo tienen no cambian, y al editarlas puede quedarse en sus líneas. Lo que no se puede es agregarlo a una factura nueva o a otra que no lo tenía. |

> **Sobre el stock:** el sistema no guarda cantidades en inventario. El tipo se desactiva y se reactiva a mano, cuando se acaba y cuando llega más mercancía.

### Quién puede qué

| Rol | Usuarios | Roles | Bodegas | Tipos |
|---|---|---|---|---|
| admin | Todos | Todos menos los base | Todas | Todos |
| empresa | **Solo sus bodegueros** | No entra (403) | **Solo las de su empresa** | Los de las bodegas de su empresa |
| bodeguero | Según sus permisos y su alcance de siempre | — | Las suyas | Los de sus bodegas |

La empresa desactiva **por separado** una bodega y un bodeguero: desactivar la bodega no desactiva a su bodeguero, ni al revés. Lo de otra empresa responde 404 (o 403 en tipos), sin revelar que existe.

### Para el frontend

- Un interruptor por fila en los listados de usuarios, roles, bodegas y tipos, que llame a `PATCH /{id}/estado`.
- Los listados ya filtran con `?estado=true` o `?estado=false`; sin el parámetro devuelven ambos.
- Ocultar el interruptor en los 4 roles base y en la fila del propio usuario.
- En el formulario de factura conviene listar solo los tipos activos (`GET /tipos?estado=true&bodega_id=...`), y en el de usuarios solo los roles activos (`GET /roles?estado=true`).

---

## 2. Borrar empresas

`DELETE /empresas/{id}`. **Solo el `admin`**; cualquier otro rol recibe 403.

### Qué borra

Si la empresa **no tiene facturas**, se borra **de forma definitiva**, en una sola operación, junto con:

- **todos sus usuarios:** el de la empresa, sus bodegueros y los de cualquier otro rol que sean de ella, con sus permisos;
- **sus bodegas;**
- **sus tipos**, también los de sus bodegas;
- su contador de numeración de facturas.

Responde **204 sin cuerpo**. Los usuarios borrados no vuelven a entrar: su token da 401. El NIT, los correos y los documentos quedan libres para volver a usarse. **No se puede deshacer.**

Funciona con la empresa en cualquier estado: `pendiente`, `activa`, `rechazada` o `suspendida`.

### Cuándo no borra nada

| Código | Cuándo | `detail` |
|---|---|---|
| 400 | Tiene facturas | `No se puede eliminar: la empresa tiene facturas. Puede suspenderla` |
| 400 | Uno de sus usuarios está a cargo de una bodega de otra empresa (solo pasa si el admin la movió) | `No se puede eliminar: la empresa tiene bodegas de otra empresa a cargo de sus usuarios. Puede suspenderla` |
| 400 | Alguien creó una factura justo mientras se borraba | `La empresa cambió mientras se eliminaba. Intente de nuevo` |
| 404 | No existe | `Empresa no encontrada` |
| 403 | No es admin | `No tiene permiso para esta acción` |

**Qué cuenta como "tiene facturas":** las de la empresa, las de sus bodegas, las que crearon sus bodegueros, las que están a nombre de uno de sus usuarios y las de cualquier empresa que tengan uno de sus tipos en el detalle.

**Por qué las facturas lo impiden:** también son de los clientes que las recibieron y son el respaldo de lo entregado. Si una empresa con facturas no debe seguir operando, se suspende con `PATCH /empresas/{id}/estado` y `{"estado": "suspendida"}`: nadie de ella entra y sus clientes siguen viendo sus facturas.

Si falla, no se borra nada. Mientras se borra, la empresa queda bloqueada y nadie puede agregarle usuarios, bodegas ni tipos.

### Para el frontend

- Antes de borrar, pedir confirmación indicando lo que se va: `total_bodegueros` y `total_bodegas` vienen en `GET /empresas/{id}`.
- Si `total_facturas` es mayor que 0, ofrecer **Suspender** en lugar de **Eliminar**.

---

## Cambios respecto a lo anterior

| Antes | Ahora |
|---|---|
| El estado solo se cambiaba con el `PUT` | También con `PATCH /{id}/estado` |
| El `PUT` aceptaba desactivar un rol base | 400 |
| Se podía asignar un rol inactivo | 400 `El rol indicado no está activo` |
| Se podía facturar con un tipo inactivo | 400 `Uno o más tipos están inactivos` |
| `DELETE /empresas/{id}` con bodegueros, bodegas o tipos: 400 | Los borra con la empresa |
| Con facturas: 400 `...tiene bodegueros, bodegas, tipos y facturas...` | 400 `No se puede eliminar: la empresa tiene facturas. Puede suspenderla` |

## Pruebas

- `tests/test_t15_estado.py`: el `PATCH` de los cuatro módulos, la validación del booleano, los permisos y lo que pasa al desactivar.
- `tests/test_t14_crud_empresas.py`: el borrado con datos, cada forma de "tener facturas", la bodega ajena, la concurrencia y el bloqueo.
- Las tablas de permisos, aislamiento y seguridad (`test_t2`, `test_t7`, `test_t11`, `test_t12`) incluyen las rutas nuevas.

## Para probarlo

Reiniciar el servidor: hoy corre sin `--reload`.

```powershell
venv\Scripts\uvicorn.exe app.config.main:app --host 0.0.0.0 --port 8000
```

Los endpoints aparecen en `http://192.168.20.49:8000/docs`, en Usuarios, Roles, Bodegas, Tipos y Empresas.
