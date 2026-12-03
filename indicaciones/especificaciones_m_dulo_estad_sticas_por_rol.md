# Especificaciones del Módulo de Estadísticas Personalizadas por Rol (`GET /estadisticas/resumen`)

> **Problema resuelto:** Evitar que los 4 roles vean una plantilla genérica idéntica (4 tarjetas + 1 gráfica + 1 tabla). Cada rol tendrá un **layout, una jerarquía visual, acciones rápidas y un contrato de datos propios** diseñados para su operativa real.
> **Destinatarios:** Equipo Backend (FastAPI + SQLAlchemy 2 + MySQL 8.4) y Frontend / OpenCode (Vue 3.5 + CSS puro + `@lucide/vue` + Vitest).

---

## 1. Reglas de Seguridad y Aislamiento (Backend)

1. **Alcance forzado por JWT:** El backend extrae `user_id` del token, consulta en MySQL su `rol`, `empresa_id` y `bodega_id` actualizados en cada request, e ignora cualquier parámetro de URL que intente escapar de su ámbito:
   * `admin`: Acceso global; puede filtrar opcionalmente por `empresa_id`.
   * `empresa`: Forzado a `empresa_id == current_user.empresa_id`. Si envía `bodega_id` o `bodeguero_id` ajeno, devuelve `403 Forbidden`.
   * `bodeguero`: Forzado a `bodega_id == current_user.bodega_id`. Ignora cualquier `empresa_id` o `bodega_id` de la URL.
   * `cliente`: Forzado a `cliente_id == current_user.id`.
2. **Protección matemática:** Si el denominador es `0`, todos los porcentajes (`efectividad`, `progreso`, `porcentaje`) deben devolverse como `0.0` (nunca `NaN` ni `null`).

---

## 2. Los 4 Diseños Personalizados (UI + Datos por Rol)

### 2.1 Administrador (`admin`) — *Centro de Comando SaaS y Gobernanza*
* **Mentalidad:** Auditar el crecimiento de la plataforma, aprobar empresas nuevas y supervisar qué organizaciones lideran el volumen.
* **Arquitectura Visual (`DashboardAdmin.vue`):**
  1. **Banner de Gobernanza (Accionable):** Si `pendientes_aprobacion > 0`, barra superior destacada en ámbar con ícono `ShieldAlert`: *"Tienes X empresas esperando revisión"* + botón directo *"Revisar solicitudes →"* (`router.push('/empresas')`).
  2. **Fila de 3 Macro-Métricas (Grid 3 columnas):** *Empresas Activas*, *Clientes Globales Registrados* y *Volumen Histórico de Facturas*.
  3. **Bloque Dividido (60% / 40%):**
     * *Izquierda — Leaderboard de Empresas:* Lista visual con medallas/posición (`#1`, `#2`, `#3`...), razón social, cantidad de bodegas, total facturas y barra de efectividad.
     * *Derecha — Salud Global del Ciclo (Barra Apilada Horizontal CSS):* Una sola barra segmentada en colores (`--success`, `--warning`, `--danger`) mostrando qué % de toda la red termina en *Completadas*, *En Tránsito* y *Rechazadas*.
* **Filtros:** Presets (`30 días`, `Trimestre`, `Año`) + selector de **Empresa** (`Todas` o puntual).

---

### 2.2 Empresa (`empresa`) — *Control Multi-Sucursal y Calidad Logística*
* **Mentalidad:** Comparar el rendimiento entre sus bodegas, evaluar a sus bodegueros y atacar las causas raíz de rechazo.
* **Arquitectura Visual (`DashboardEmpresa.vue`):**
  1. **Matriz de Sucursales (Cards por Bodega, Grid adaptativo):** En lugar de una tabla fría, cada bodega de la empresa se muestra como una tarjeta operativa con: nombre de la bodega, nombre del **Bodeguero responsable**, contador de *Emitidas / Completadas / Rechazadas* y una barra de progreso CSS de efectividad.
  2. **Bloque Dividido (50% / 50%):**
     * *Izquierda — Diagnóstico de Motivos de Rechazo:* Barras horizontales proporcionales agrupando los `motivo_rechazo` más repetidos (ej. *"Mercancía incompleta — 7 casos (46%)"*) con botón *"Ver facturas"* que navega a `/facturas?estado=rechazada`.
     * *Derecha — Ranking de Bodegueros:* Tarjetas compactas con el desempeño individual de cada bodeguero de la empresa (entregas cerradas y tasa de éxito).
  3. **Franja Inferior:** Distribución por **Tipo de Producto** (píldoras con porcentaje).
* **Filtros:** Rango de fechas + **Bodega** (`Todas mis bodegas` o puntual) + **Bodeguero** + **Tipo de producto**.

---

### 2.3 Bodeguero (`bodeguero`) — *Tablero de Turno y Cola Operativa (Mobile-First)*
* **Mentalidad:** Operación contra reloj en bodega/campo (ideal para Capacitor). No quiere gráficos históricos largos; quiere saber **qué despachar ya, qué falta por firmar y qué le rechazaron hoy**.
* **Arquitectura Visual (`DashboardBodeguero.vue`):**
  1. **Barra de Meta del Turno (Progreso lineal CSS):** Encabezado grande: *"Progreso del periodo: 14 de 18 entregas cerradas (77.8%)"* con barra de progreso gruesa usando `--accent`.
  2. **Cola Operativa en 3 Columnas de Acción (Pipeline visual):**
     * *Columna 1 — Listas para Despachar (`emitida`):* Número gigante + botón directo *"Ir a entregar →"* (`/facturas?estado=emitida`).
     * *Columna 2 — Esperando Firma (`entregada`):* Número gigante + aviso de facturas en calle pendientes de firma del cliente.
     * *Columna 3 — Rechazadas en mi Bodega (`rechazada`):* Número gigante en rojo.
  3. **Bandeja de Incidencias (Lista urgente):** Tarjetas rojas compactas con las últimas facturas rechazadas mostrando `numero_factura`, *Cliente* y el **`motivo_rechazo` completo** en primer plano.
* **Filtros:** Solo botones rápidos de turno (`Hoy`, `Últimos 7 días`, `Este mes`) y **Tipo de producto** (sin selectores administrativos innecesarios).

---

### 2.4 Cliente (`cliente`) — *Centro de Recepciones y Directorio de Proveedores*
* **Mentalidad:** Tranquilidad sobre qué pedidos vienen en camino, acceso rápido para firmar entregas pendientes y control de sus empresas proveedoras.
* **Arquitectura Visual (`DashboardCliente.vue`):**
  1. **Banner de Acción Inmediata (si hay entregas pendientes):** Si `pendientes_firma > 0`, tarjeta destacada con ícono `PackageCheck`: *"Tienes X entregas esperando tu recepción o firma"* + botón *"Revisar y firmar ahora →"* (`/facturas`).
  2. **Resumen Personal Dual (2 tarjetas grandes):** *Entregas Recibidas Conformes* (verde) vs. *Entregas Rechazadas* (rojo).
  3. **Directorio Visual de Empresas Proveedoras (Grid de tarjetas):** Por cada empresa que le ha facturado, muestra una tarjeta con el nombre de la **Empresa**, su NIT, total de pedidos recibidos y badge de conformidad, más una lista limpia de sus **Últimos 5 movimientos**.
* **Filtros:** Rango de fechas + **Empresa proveedora** (solo las que le han facturado) + **Estado** (`Todas`, `Pendientes`, `Aceptadas`, `Rechazadas`).

---

## 3. Contratos JSON por Rol (`GET /estadisticas/resumen`)

El backend devuelve `generado_para` junto con el objeto específico del rol solicitado (eliminando el arreglo genérico `kpis[]` igual para todos):

### 3.1 Respuesta cuando `generado_para == "admin"`
```json
{
  "generado_para": "admin",
  "periodo": { "fecha_inicio": "2026-11-01", "fecha_fin": "2026-11-30" },
  "filtros_disponibles": {
    "empresas": [{ "id": 1, "nombre": "Logística Santander S.A.S." }]
  },
  "gobernanza": {
    "empresas_activas": 18,
    "empresas_pendientes": 3,
    "clientes_globales": 1240,
    "volumen_facturas": 4890
  },
  "salud_ciclo": {
    "completadas_pct": 86.5,
    "en_transito_pct": 8.2,
    "rechazadas_pct": 5.3
  },
  "ranking_empresas": [
    { "id": 1, "razon_social": "Logística Santander S.A.S.", "bodegas": 4, "facturas": 1250, "efectividad": 96.2 }
  ]
}
```

### 3.2 Respuesta cuando `generado_para == "empresa"`
```json
{
  "generado_para": "empresa",
  "periodo": { "fecha_inicio": "2026-11-01", "fecha_fin": "2026-11-30" },
  "filtros_disponibles": {
    "bodegas": [{ "id": 1, "nombre": "Bodega Norte" }],
    "bodegueros": [{ "id": 5, "nombre": "Pedro Gómez" }],
    "tipos": [{ "id": 1, "nombre": "Electrónica" }]
  },
  "sucursales": [
    {
      "id": 1,
      "nombre": "Bodega Norte",
      "bodeguero": "Pedro Gómez",
      "emitidas": 90,
      "completadas": 86,
      "rechazadas": 4,
      "efectividad": 95.5
    }
  ],
  "motivos_rechazo": [
    { "motivo": "Mercancía incompleta", "cantidad": 7, "porcentaje": 46.7 },
    { "motivo": "Dirección errónea", "cantidad": 5, "porcentaje": 33.3 }
  ],
  "ranking_bodegueros": [
    { "id": 5, "nombre": "Pedro Gómez", "bodega": "Bodega Norte", "completadas": 86, "efectividad": 95.5 }
  ],
  "por_tipo": [
    { "nombre": "Electrónica", "cantidad": 85, "porcentaje": 57.4 }
  ]
}
```

### 3.3 Respuesta cuando `generado_para == "bodeguero"`
```json
{
  "generado_para": "bodeguero",
  "periodo": { "fecha_inicio": "2026-11-30", "fecha_fin": "2026-11-30" },
  "filtros_disponibles": {
    "tipos": [{ "id": 1, "nombre": "Electrónica" }]
  },
  "meta_turno": {
    "completadas": 14,
    "total_asignadas": 18,
    "porcentaje": 77.8
  },
  "cola_operativa": {
    "por_despachar": 3,
    "esperando_firma": 1,
    "rechazadas": 2
  },
  "incidencias_recientes": [
    {
      "numero_factura": "FAC-0042",
      "cliente": "Juan Pérez",
      "motivo_rechazo": "Empaque abierto al momento de la entrega",
      "fecha": "2026-11-30"
    }
  ]
}
```

### 3.4 Respuesta cuando `generado_para == "cliente"`
```json
{
  "generado_para": "cliente",
  "periodo": { "fecha_inicio": "2026-11-01", "fecha_fin": "2026-11-30" },
  "filtros_disponibles": {
    "empresas": [{ "id": 1, "nombre": "Logística Santander S.A.S." }]
  },
  "accion_requerida": {
    "pendientes_recibir_o_firmar": 2
  },
  "resumen_personal": {
    "aceptadas": 47,
    "rechazadas": 2
  },
  "proveedores": [
    { "id": 1, "razon_social": "Logística Santander S.A.S.", "nit": "901234567-8", "total_pedidos": 30, "aceptadas": 29, "rechazadas": 1 }
  ],
  "ultimos_movimientos": [
    { "numero_factura": "FAC-0088", "empresa": "Logística Santander S.A.S.", "estado": "firmada", "fecha": "2026-11-29" }
  ]
}
```

---

## 4. Implementación Modular en Frontend (OpenCode)

Para evitar mezclar plantillas en un solo archivo gigante, estructurar `src/modules/estadisticas/` así:

```text
src/modules/estadisticas/
├── api/
│   └── estadisticasApi.js
├── composables/
│   └── useEstadisticas.js
├── components/
│   ├── EstadisticasFiltros.vue      # Barra de filtros contextual según rol
│   ├── DashboardAdmin.vue           # Layout Gobernanza + Leaderboard + Barra apilada
│   ├── DashboardEmpresa.vue         # Layout Cards Sucursales + Motivos Rechazo + Ranking
│   ├── DashboardBodeguero.vue       # Layout Meta Turno + Cola 3 columnas + Incidencias
│   └── DashboardCliente.vue         # Layout Banner Firma + Proveedores + Movimientos
└── views/
    └── EstadisticasView.vue         # Orquestador con <component :is="vistaActiva" />
```

### Reglas de estilo y calidad (CSS Puro + Vitest)
* **Sin librerías externas de gráficos:** Todas las barras de progreso, barras apiladas y comparativas se construyen con `<div>` y transiciones CSS (`transition: width 0.35s ease`), usando `font-variant-numeric: tabular-nums` en los números.
* **Iconos:** Exclusivamente `@lucide/vue` (`ShieldAlert`, `Trophy`, `Warehouse`, `PackageCheck`, `AlertOctagon`, `Building2`, `CheckCircle2`).
* **Empty States:** Si una sucursal no tiene rechazos o un cliente no tiene entregas pendientes, mostrar tarjeta limpia con ícono `CheckCircle2` y mensaje positivo.
* **Mocks y Pruebas (`Vitest`):**
  * Actualizar `src/shared/api/mocks.js` con los 4 payloads específicos (`admin`, `empresa`, `bodeguero`, `cliente`).
  * Actualizar `test/estadisticas.test.js` para verificar que cada rol monta su propio sub-dashboard (`DashboardAdmin`, `DashboardEmpresa`, `DashboardBodeguero`, `DashboardCliente`) con sus elementos exclusivos y que `npm test` pasa al 100 %.