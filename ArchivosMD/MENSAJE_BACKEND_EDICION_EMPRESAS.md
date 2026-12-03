# Mensaje para el backend — Edición de empresas

> **RESPUESTO (30-11-2026):** el backend publicó los dos endpoints tal como se pidieron, con un ajuste: `razon_social` es de 1 a **100** caracteres (no 150). El frontend ya se alineó (máx. 100 en ambos formularios) y el módulo quedó completamente funcional. Contrato final registrado en `ArchivosMD/EDICION_EMPRESAS_Y_AJUSTES_UI.md`.

*(El pedido original queda abajo como registro.)*

---

---

## 1. `GET /empresas/{id}` para la propia empresa

Hoy `GET /empresas/{id}` (y todo `/empresas`) es solo del admin. Pedimos:

- La cuenta con rol `empresa` pueda consultar **su propia empresa** (`empresa_id` del token == id de la ruta). Si pide otra: **404** (igual que los demás módulos, sin revelar que existe).
- Responda **200 con la empresa completa**, los mismos campos del listado: `id`, `razon_social`, `nit`, `correo`, `telefono`, `direccion`, `representante`, `estado`, `motivo_rechazo`, `fecha_registro`, `total_bodegueros`, `total_bodegas`, `total_facturas`.
- Alternativa aceptada si prefieren: que `GET /me` traiga la empresa completa (hoy trae solo `{id, razon_social, estado}`). Con eso la vista "Mi empresa" no necesitaría el GET por id.

## 2. `PUT /empresas/{id}`

No existe todavía. Pedimos:

| Quién | Alcance | Campos aceptados |
|---|---|---|
| Rol `empresa` | **Solo su propia empresa** (otra → 404; misma política de aislamiento de bodegas/usuarios) | `razon_social`, `representante`, `correo`, `telefono`, `direccion` |
| `admin` | **Cualquier empresa** | Los mismos cinco campos |

Reglas:

- **Rechazar con 400/422** si el body incluye `nit`, `estado` o `motivo_rechazo`: esos campos no salen de estos formularios.
- Validaciones de siempre (por campo en el 422): `razon_social`, `representante`, `correo`, `telefono`, `direccion` obligatorios; correo con formato; teléfono de 7 a 15 dígitos (solo números); `razon_social` máx. 150, `representante` 100, `direccion` 200, correo 100.
- Duplicados: correo o NIT repetidos → 400/409 con `detail` claro (el front ya muestra el mensaje del backend).
- Responde **200 con la empresa completa** (igual que el GET del punto 1), para que el front actualice la fila del listado sin recargar.
- La empresa solo puede editarse si está **activa**? Nos sirve igual que aplique la regla que ya usan en `/me`/login: si no está activa, sus tokens ya no pasan, así que no hace falta regla extra.

## 3. Permisos

- No pedimos permiso nuevo: el `PUT` de una empresa propia lo permite el **rol `empresa`** directamente (como sus bodegas y usuarios), y el del admin el **rol `admin`**.
- El frontend ya oculta correctamente: "Mi empresa" solo existe para el rol `empresa`, y "Editar datos" del admin solo está en `/empresas` (módulo exclusivo del admin, como siempre).

---

## Qué pasa mientras tanto en el frontend

- **Modo demo** (`VITE_USE_MOCKS=true`): todo funciona con mocks (`empresa@entrega.com / Empresa123*`).
- **Modo real**: "Mi empresa" muestra un aviso y deshabilita el botón si el `GET` falla. El admin puede abrir el formulario de edición (se siembra con los datos del listado), pero el `PUT` devolverá error hasta que exista.

Con esos dos puntos el módulo queda **completamente funcional** en web y en la app móvil (misma base de código). Cualquier ajuste de nombres o reglas, nos dicen y lo alineamos. ¡Gracias! 🚀
