# Guía de Estructura Visual, Proporciones y Reglas de UI

Referencia enfocada en **tamaños, espaciados, bordes, jerarquía visual, comportamiento de botones, validación de formularios, modales y tablas** (agnóstica a la paleta de colores y al menú/layout).

---

## 1. Proporciones, bordes, sombras y tipografía base

- **Superficies principales** (tablas, tarjetas, paneles, modales):
  - `border-radius: 12px`
  - `border: 1px solid` (borde sutil)
  - Sombra suave en tarjetas/tablas: `0 1px 3px rgb(0 0 0 / 6%)`
  - Sombra elevada en modales: `0 10px 30px rgb(0 0 0 / 20%)`
  - Sombra en alertas flotantes: `0 10px 28px rgb(15 23 42 / 18%)`
- **Controles interactivos** (inputs, selects, botones, badges de filtro):
  - `border-radius: 8px` (píldoras/badges usan `999px`)
  - `border: 1px solid`
- **Jerarquía tipográfica**:
  - Título de página (`h1`): `1.5rem`, descripción debajo con `margin-top: 4px`.
  - Título de modal (`h2`): `1.1rem` (en confirmación `1.2rem`).
  - Encabezados de tabla (`th`): `0.85rem`, `font-weight: 600`.
  - Labels de formulario: `0.85rem`, `font-weight: 600`.
  - Textos de tabla/paginación: `0.9rem` – `0.95rem`.
  - Badges / píldoras de estado: `0.8rem`, `font-weight: 600`, `padding: 4px 10px`, con punto indicador de `7px × 7px`.
  - Mensajes de error inline: `0.78rem`, `font-weight: 500`, `line-height: 1.25`.
  - Hints / ayudas debajo del campo: `0.75rem`, `line-height: 1.25`.
- **Tamaños de iconos** (`@lucide/vue`):
  - `14px`: dentro de botones pequeños de tabla/paginación y botón Eliminar del footer.
  - `16px`: dentro de botones principales, buscador, botón limpiar y ojo de contraseña.

---

## 2. Regla de altura uniforme en barras y filtros

Para que ningún control quede desalineado en barras de búsqueda o filtros:
- Todos los `input` (excepto `checkbox` y `radio`), `select`, botones de acción de filtro (ej. `Limpiar` o `Actualizar`) y selectores de fecha deben compartir **`height: 40px; min-height: 40px`**.
- El botón de limpiar búsqueda/filtros es cuadrado **`40px × 40px`** y **solo aparece cuando hay algún filtro o búsqueda activa** (evita ruido visual cuando está limpio).
- Las barras de filtros usan `display: flex; align-items: center; gap: 16px; flex-wrap: wrap;` para acomodarse sin romperse en pantallas medianas.

---

## 3. Botones: tamaños, ubicación y reglas de habilitación

### Tamaños
| Tipo de botón | Padding / Tamaño | Uso |
|---|---|---|
| **Estándar** (`.btn`, `.btn--primary`, `.btn--danger`) | `padding: 8px 12px` (toolbar) / `8px 14px` (modal), `border-radius: 8px`, `gap: 6px` | Crear, Cancelar, Guardar cambios, Eliminar en modal |
| **Compacto** (`.btn--small`) | `padding: 5px 10px`, `font-size: 0.85rem`, icono `14px` | Acciones por fila en tablas y botones `Anterior` / `Siguiente` |
| **Cuadrado de icono** | `40px × 40px` (`min-height: 40px`) | Limpiar búsqueda / filtros |

### Reglas de estado y habilitación (`:disabled`)
Estilo visual universal cuando está deshabilitado: `opacity: 0.5; cursor: not-allowed;`.

1. **Botón Guardar / Crear en modal de formulario**:
   - Se deshabilita si: `loading || camposInvalidos || sinCambios`.
   - `loading`: mientras procesa la petición (cambia el texto a `"Guardando..."`).
   - `camposInvalidos`: si cualquier campo no pasa validación; además muestra un aviso discreto en el footer: *"Completa los campos marcados para guardar."*
   - `sinCambios`: en modo edición, si todos los valores siguen iguales a los iniciales (y no hay cambios extra en slots), evitando envíos vacíos.
2. **Botón Eliminar (modal edición y confirmación)**:
   - Se deshabilita únicamente mientras `loading` es `true` (en confirmación muestra `"Eliminando..."`).
3. **Botón Activar / Desactivar en fila de tabla**:
   - Si una dependencia superior está inactiva/suspendida (ej. empresa suspendida), el botón queda deshabilitado con un `title` explicativo al pasar el cursor.
4. **Botones de paginación**:
   - `Anterior`: deshabilitado en página `1`.
   - `Siguiente`: deshabilitado en la última página.

---

## 4. Inputs y validación de campos (3 capas)

- **Estilo de campo**: `width: 100%`, `padding: 8px`, `border-radius: 8px`, `height: 40px` (salvo `textarea`).
- **Campos obligatorios**: llevan `*` junto al `label`.
- **Campos de contraseña**: botón de ojo posicionado dentro del input a la derecha (`right: 8px`, `padding-right: 36px` en el input) para alternar visibilidad.

### Comportamiento de validación en 3 capas
1. **Bloqueo al teclear (`@keydown`)**:
   - Impide escribir caracteres inválidos antes de que aparezcan (`digitsOnly`, `lettersDigitsOnly`, `noSpaces`), permitiendo atajos (`Ctrl`/`Cmd`/`Alt`).
2. **Limpieza al escribir o pegar (`@input`)**:
   - Limpia lo pegado con los mismos filtros, aplica `trimStart()`, recorta a `maxLength` y activa `inputmode="numeric"` en móviles cuando corresponde.
3. **Validación en vivo + feedback inline**:
   - Evalúa en orden: `required` -> `maxLength` / `minLength` -> `email` -> `pattern` -> `number` (`integer`, `min`, `max`).
   - El mensaje de error aparece inmediatamente debajo del input reemplazando al texto de ayuda (`hint`) mientras haya error.
   - Al enviar, se aplica `.trim()` automático a todos los textos.

---

## 5. Modales: tamaños, estructura y qué va dentro

### Contenedor y tamaños
- Backdrop oscuro semitransparente (`rgb(17 24 39 / 55%)`) con `padding: 16px` alrededor del panel para que nunca toque los bordes de la pantalla en móvil.
- Panel con `max-height: 92vh` y `overflow-y: auto` (solo hace scroll el contenido, no la página detrás).
- **Anchos máximos estándar**:
  - **Confirmación de borrado**: `400px`
  - **Modal compacto**: `560px`
  - **Formulario crear/editar**: `600px`
  - **Detalle / flujo completo (ej. factura + productos + firma)**: `860px`
- **Accesibilidad**: `role="dialog"` (o `alertdialog` en confirmaciones), `aria-modal="true"`, cierre con tecla `Escape` y clic fuera.

### Qué va dentro de cada modal
1. **Modal de Formulario (Crear / Editar)**:
   - **Header** (`padding: 16px 20px`, borde inferior): título a la izquierda + botón `×` a la derecha.
   - **Body** (`padding: 20px`): grilla de **2 columnas** (`grid-template-columns: repeat(2, minmax(0, 1fr))`, `gap: 12px`; pasa a `1 columna` en `<= 600px`). Campos largos (`textarea` o `fullWidth`) ocupan las 2 columnas (`grid-column: 1 / -1`).
   - **Footer sticky** (`position: sticky; bottom: 0; padding: 12px 20px; border-top: 1px solid`): siempre visible aunque el formulario tenga scroll.
     - **Izquierda**: botón **Eliminar** (solo en modo edición y si tiene permiso).
     - **Derecha**: aviso si faltan campos + **Cancelar** + **Crear / Guardar cambios**.
2. **Modal de Confirmación de Eliminación**:
   - Contenido centrado (`padding: 24px`): icono circular de alerta arriba (`44px × 44px`), título, mensaje explicativo, caja resaltada con el nombre exacto del registro a eliminar (`padding: 10px; border-radius: 8px; font-weight: 600; word-break: break-word`) y botones centrados (**Cancelar** y **Eliminar**).
3. **Modal de Detalle / Flujo**:
   - Encabezado con estado (`StatusBadge`), resumen en bloques/tarjetas, tabla de ítems y botones de acción del flujo al pie.

---

## 6. Tablas (`DataTable`) y qué mostrar en cada lugar

- **Contenedor tarjeta**: envuelve toolbar + tabla + footer en un único bloque con `border-radius: 12px`, `border: 1px solid` y `overflow: hidden`.
- **Toolbar superior** (`padding: 14px 16px`, `border-bottom: 1px solid`):
  - Izquierda: buscador (icono + input de `40px` + botón limpiar condicional).
  - Derecha: botón principal de creación (en `<= 480px` pasa a `width: 100%` centrado).
- **Tabla con scroll horizontal**:
  - Envuelta en `overflow-x: auto` para que en móvil o pantallas estrechas la tabla haga scroll interno sin desbordar la página.
  - Encabezados (`th`): `padding: 10px 16px`, `white-space: nowrap`.
  - Celdas (`td`): `padding: 10px 16px`, `vertical-align: middle`. Valores nulos se muestran como `—`.
  - Última columna **Acciones**: alineada a la derecha (`text-align: right; white-space: nowrap;`), con `gap: 6px` entre botones.
- **Regla de limpieza visual (Tabla vs Modal)**:
  - En las filas de la tabla se dejan **solo acciones esenciales** (`Editar`, o `Activar/Desactivar`, o `Ver / PDF` en listados de consulta).
  - **El botón `Eliminar` no se repite en cada fila**: vive dentro del footer del modal de edición para evitar clics accidentales y saturación de botones.
- **Estado vacío**: una fila ocupando todas las columnas con texto centrado (*"No hay registros."*).
- **Footer de paginación** (`padding: 12px 16px`):
  - Izquierda: contador `"Mostrando X-Y de Z"` (o `"Sin resultados"`).
  - Derecha: `Anterior` · `"Página A de B"` · `Siguiente`.

---

## 7. Alertas flotantes y transiciones

- **Alertas (Toast)**: posición fija arriba a la derecha (`top: 74px; right: 20px; z-index: 80`), ancho máximo `min(440px, calc(100vw - 32px))`, `border-radius: 10px`, `padding: 12px 14px`, cierre automático a los `5000ms` (o `0` para fijarla) y botón `×`.
- **Transiciones suaves**:
  - Modales: `0.22s ease` (opacidad + escala `0.97` -> `1` + `8px` vertical).
  - Alertas: `0.2s ease` (opacidad + `8px` vertical).
  - Cambio de vista: `0.18s ease` (opacidad + `6px` vertical).
  - Siempre respetar `@media (prefers-reduced-motion: reduce)` desactivando animaciones.
