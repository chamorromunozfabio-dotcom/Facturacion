/** Reglas puras del panel de estadísticas. Sin Vue, sin store y sin API. */

const formateador = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })

function fechaISO(fecha) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export function fechaHoyISO(hoy = new Date()) {
  return fechaISO(hoy)
}

/** Rango inicial: últimos 3 meses (desde el 1.° de hace dos meses) hasta hoy. */
export function rangoPorDefecto(hoy = new Date()) {
  return {
    desde: fechaISO(new Date(hoy.getFullYear(), hoy.getMonth() - 2, 1)),
    hasta: fechaISO(hoy),
  }
}

/** Calcula un rango rápido en días hacia atrás (0 = hoy, 6 = 7 días, 29 = 30 días). */
export function rangoPreset(dias, hoy = new Date()) {
  const fin = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const inicio = new Date(fin)
  inicio.setDate(fin.getDate() - Math.max(0, Number(dias) || 0))
  return {
    desde: fechaISO(inicio),
    hasta: fechaISO(fin),
  }
}

export function formatearValor(valor, sufijo = '', formato = '') {
  const numero = Number(valor)
  const texto = formateador.format(Number.isFinite(numero) ? numero : 0)
  if (formato === 'porcentaje') return `${texto}%`
  if (formato === 'moneda') return `${texto} $`
  return sufijo ? `${texto} ${sufijo}` : texto
}

function pct(valor) {
  const num = Number.parseFloat(String(valor ?? '0').replace('%', ''))
  return Number.isFinite(num) ? Math.max(0, Math.min(100, Number(num.toFixed(1)))) : 0
}

function kpiValor(data, clave) {
  const lista = [...(data?.kpis ?? []), ...(data?.tarjetas ?? [])]
  return Number(lista.find((item) => item?.clave === clave)?.valor ?? 0)
}

function normalizarFiltros(filtros) {
  return {
    empresas: Array.isArray(filtros?.empresas) ? filtros.empresas : [],
    bodegas: Array.isArray(filtros?.bodegas) ? filtros.bodegas : [],
    bodegueros: Array.isArray(filtros?.bodegueros) ? filtros.bodegueros : [],
    tipos: Array.isArray(filtros?.tipos) ? filtros.tipos : [],
    estados: Array.isArray(filtros?.estados) ? filtros.estados : [],
  }
}

function normalizarEstadosFacturas(data) {
  const directo = data?.estados_facturas
  if (directo && typeof directo === 'object') {
    return {
      emitida: Number(directo.emitida ?? 0),
      pendiente: Number(directo.pendiente ?? directo.entregada ?? 0),
      firmada: Number(directo.firmada ?? 0),
      recibida: Number(directo.recibida ?? directo.completada ?? 0),
      rechazada: Number(directo.rechazada ?? 0),
    }
  }
  const porEstado = (data?.series ?? []).find((s) => s.clave === 'por_estado')?.datos ?? []
  const sumaEstado = (etiquetas) =>
    porEstado
      .filter((d) => etiquetas.includes(String(d.etiqueta ?? '').toLowerCase()))
      .reduce((acc, d) => acc + Number(d.valor ?? 0), 0)
  return {
    emitida: sumaEstado(['emitida']),
    pendiente: sumaEstado(['pendiente', 'entregada']),
    firmada: sumaEstado(['firmada']),
    recibida: sumaEstado(['recibida', 'completada']),
    rechazada: sumaEstado(['rechazada']),
  }
}

function adaptarAdmin(data) {
  const ranking = Array.isArray(data?.ranking_empresas)
    ? data.ranking_empresas.map((fila, idx) => ({
        id: fila.id ?? idx + 1,
        razon_social: fila.razon_social ?? fila.nombre ?? 'Empresa',
        bodegas: Number(fila.bodegas ?? 0),
        facturas: Number(fila.facturas ?? 0),
        completadas: Number(fila.completadas ?? Math.round((Number(fila.facturas ?? 0) * pct(fila.efectividad)) / 100)),
        total_facturado: Number(fila.total_facturado ?? 0),
        efectividad: pct(fila.efectividad),
      }))
    : (data?.desglose_principal?.filas ?? []).map((fila, idx) => ({
        id: fila.id ?? idx + 1,
        razon_social: fila.razon_social ?? fila.nombre ?? 'Empresa',
        bodegas: Number(fila.bodegas ?? 0),
        facturas: Number(fila.facturas ?? 0),
        completadas: Number(fila.completadas ?? 0),
        total_facturado: Number(fila.total_facturado ?? 0),
        efectividad: pct(fila.efectividad),
      }))

  const estadosFacturas = normalizarEstadosFacturas(data)
  const completadas = estadosFacturas.recibida + estadosFacturas.firmada
  const transito = estadosFacturas.emitida + estadosFacturas.pendiente
  const rechazadas = estadosFacturas.rechazada
  const totalEstados = completadas + transito + rechazadas

  const saludCiclo = data?.salud_ciclo ?? {
    completadas_pct: totalEstados
      ? Number(((completadas / totalEstados) * 100).toFixed(1))
      : pct(kpiValor(data, 'tasa_entrega_global')),
    en_transito_pct: totalEstados ? Number(((transito / totalEstados) * 100).toFixed(1)) : 0,
    rechazadas_pct: totalEstados ? Number(((rechazadas / totalEstados) * 100).toFixed(1)) : 0,
  }

  const gobernanza = data?.gobernanza ?? {
    empresas_activas: kpiValor(data, 'empresas_activas'),
    empresas_pendientes: kpiValor(data, 'empresas_pendientes'),
    empresas_suspendidas_rechazadas: kpiValor(data, 'empresas_suspendidas_rechazadas'),
    clientes_globales: kpiValor(data, 'clientes_globales'),
    volumen_facturas:
      kpiValor(data, 'volumen_facturas') ||
      kpiValor(data, 'facturas') ||
      ranking.reduce((acc, r) => acc + Number(r.facturas ?? 0), 0),
  }

  const usuariosPorRol = {
    admin: Number(gobernanza.usuarios_por_rol?.admin ?? 0),
    empresa: Number(gobernanza.usuarios_por_rol?.empresa ?? gobernanza.empresas_activas ?? 0),
    bodeguero: Number(gobernanza.usuarios_por_rol?.bodeguero ?? 0),
    cliente: Number(gobernanza.usuarios_por_rol?.cliente ?? gobernanza.clientes_globales ?? 0),
  }
  const sumaRoles =
    usuariosPorRol.admin + usuariosPorRol.empresa + usuariosPorRol.bodeguero + usuariosPorRol.cliente

  const plataforma = data?.plataforma ?? {
    usuarios_total: Number(gobernanza.usuarios_total ?? sumaRoles),
    usuarios_activos: Number(gobernanza.usuarios_activos ?? sumaRoles),
    usuarios_inactivos: Number(gobernanza.usuarios_inactivos ?? 0),
    usuarios_por_rol: usuariosPorRol,
    bodegas_activas: ranking.reduce((acc, r) => acc + Number(r.bodegas ?? 0), 0),
    bodegas_totales: ranking.reduce((acc, r) => acc + Number(r.bodegas ?? 0), 0),
    empresas_activas: Number(gobernanza.empresas_activas ?? 0),
    empresas_pendientes: Number(gobernanza.empresas_pendientes ?? 0),
    empresas_suspendidas_rechazadas: Number(gobernanza.empresas_suspendidas_rechazadas ?? 0),
    total_facturas: Number(gobernanza.volumen_facturas ?? totalEstados),
  }

  return {
    gobernanza,
    plataforma,
    salud_ciclo: saludCiclo,
    ranking_empresas: ranking,
  }
}

function adaptarEmpresa(data) {
  const sucursales = Array.isArray(data?.sucursales)
    ? data.sucursales
    : (data?.desglose_principal?.filas ?? []).map((fila, idx) => ({
        id: fila.id ?? idx + 1,
        nombre: fila.nombre ?? 'Bodega',
        bodeguero: fila.bodeguero ?? fila.subtexto ?? 'Sin asignar',
        emitidas: Number(fila.emitidas ?? 0),
        completadas: Number(fila.completadas ?? 0),
        rechazadas: Number(fila.rechazadas ?? 0),
        efectividad: pct(fila.efectividad),
      }))

  const topProductos = (data?.series ?? []).find((s) => s.clave === 'top_productos')?.datos ?? []
  const totalTop = topProductos.reduce((acc, d) => acc + Number(d.valor ?? 0), 0) || 1
  const porTipo = Array.isArray(data?.por_tipo)
    ? data.por_tipo
    : topProductos.map((d) => ({
        nombre: d.etiqueta,
        cantidad: Number(d.valor ?? 0),
        porcentaje: Number(((Number(d.valor ?? 0) / totalTop) * 100).toFixed(1)),
      }))

  return {
    sucursales,
    ranking_bodegueros: Array.isArray(data?.ranking_bodegueros) ? data.ranking_bodegueros : [],
    resumen_bodegas: data?.resumen_bodegas ?? null,
    resumen_bodegueros: data?.resumen_bodegueros ?? null,
    por_tipo: porTipo,
  }
}

function adaptarBodeguero(data) {
  const porDespachar = Number(data?.cola_operativa?.por_despachar ?? kpiValor(data, 'por_despachar'))
  const esperandoFirma = Number(data?.cola_operativa?.esperando_firma ?? kpiValor(data, 'sin_firma'))
  const rechazadas = Number(data?.cola_operativa?.rechazadas ?? kpiValor(data, 'rechazadas'))
  const completadas = Number(data?.meta_turno?.completadas ?? kpiValor(data, 'completadas'))
  const totalAsignadas = Number(
    data?.meta_turno?.total_asignadas ?? Math.max(completadas + porDespachar + esperandoFirma + rechazadas, completadas),
  )

  return {
    meta_turno: data?.meta_turno ?? {
      completadas,
      total_asignadas: totalAsignadas,
      porcentaje: totalAsignadas ? Number(((completadas / totalAsignadas) * 100).toFixed(1)) : 0,
    },
    cola_operativa: data?.cola_operativa ?? {
      por_despachar: porDespachar,
      esperando_firma: esperandoFirma,
      rechazadas,
    },
    por_tipo: Array.isArray(data?.por_tipo) ? data.por_tipo : [],
    incidencias_recientes: Array.isArray(data?.incidencias_recientes)
      ? data.incidencias_recientes
      : (data?.alertas_detalle ?? []).map((a) => ({
          factura_id: a.factura_id,
          numero_factura: a.numero_factura,
          cliente: a.cliente ?? '',
          motivo_rechazo: a.motivo_rechazo,
          fecha: a.fecha,
        })),
  }
}

function adaptarCliente(data) {
  const proveedores = Array.isArray(data?.proveedores)
    ? data.proveedores
    : (data?.desglose_principal?.filas ?? []).map((fila, idx) => ({
        id: fila.id ?? idx + 1,
        razon_social: fila.razon_social ?? fila.nombre ?? fila.empresa ?? 'Empresa',
        nit: fila.nit ?? '',
        total_pedidos: Number(fila.total_facturas ?? fila.total ?? 0),
        aceptadas: Number(fila.aceptadas ?? 0),
        rechazadas: Number(fila.rechazadas ?? 0),
      }))

  return {
    accion_requerida: data?.accion_requerida ?? {
      pendientes_recibir_o_firmar: kpiValor(data, 'pendientes_accion'),
    },
    resumen_personal: data?.resumen_personal ?? {
      aceptadas: kpiValor(data, 'recibidas_total'),
      rechazadas: kpiValor(data, 'rechazadas_total'),
    },
    proveedores,
    ultimos_movimientos: Array.isArray(data?.ultimos_movimientos) ? data.ultimos_movimientos : [],
  }
}

/** Defensa ante respuestas incompletas y adaptación entre contrato nuevo y actual del backend. */
export function normalizarResumen(data) {
  if (!data) {
    return {
      periodo: {},
      generado_para: '',
      filtros_disponibles: normalizarFiltros(null),
      kpis: [],
      serie_temporal: [],
      desglose_principal: null,
      alertas_detalle: [],
      estados_facturas: { emitida: 0, pendiente: 0, firmada: 0, recibida: 0, rechazada: 0 },
      facturacion: null,
      gobernanza: null,
      plataforma: null,
      salud_ciclo: null,
      ranking_empresas: [],
      sucursales: [],
      ranking_bodegueros: [],
      resumen_bodegas: null,
      resumen_bodegueros: null,
      por_tipo: [],
      meta_turno: null,
      cola_operativa: null,
      incidencias_recientes: [],
      accion_requerida: null,
      resumen_personal: null,
      proveedores: [],
      ultimos_movimientos: [],
    }
  }

  const rol = data?.generado_para ?? ''
  return {
    periodo: data?.periodo ?? {},
    generado_para: rol,
    filtros_disponibles: normalizarFiltros(data?.filtros_disponibles),
    // Campos que siguen llegando en el contrato nuevo y usan los dashboards.
    kpis: Array.isArray(data?.kpis) ? data.kpis : [],
    serie_temporal: Array.isArray(data?.serie_temporal) ? data.serie_temporal : [],
    desglose_principal: data?.desglose_principal ?? null,
    alertas_detalle: Array.isArray(data?.alertas_detalle) ? data.alertas_detalle : [],
    estados_facturas: normalizarEstadosFacturas(data),
    facturacion: data?.facturacion ?? null,
    ...(rol === 'admin' || data?.gobernanza ? adaptarAdmin(data) : {}),
    ...(rol === 'empresa' || data?.sucursales ? adaptarEmpresa(data) : {}),
    ...(rol === 'bodeguero' || data?.meta_turno ? adaptarBodeguero(data) : {}),
    ...(rol === 'cliente' || data?.proveedores || data?.resumen_personal ? adaptarCliente(data) : {}),
  }
}

export function esSerieBarras(serie) {
  return serie?.tipo === 'barras' && Array.isArray(serie.datos) && serie.datos.length > 0
}

/** La serie temporal del backend (`por_fecha`) llega con `tipo: 'linea'`. */
export function esSerieLinea(serie) {
  return serie?.tipo === 'linea' && Array.isArray(serie.datos) && serie.datos.length > 0
}

export function maximoDe(serie) {
  const valores = (serie?.datos ?? []).map((dato) => Number(dato.valor) || 0)
  return Math.max(0, ...valores)
}

export function rangoInvalido(desde, hasta, hoy = fechaHoyISO()) {
  if (desde && desde > hoy) return true
  if (hasta && hasta > hoy) return true
  return Boolean(desde && hasta && desde > hasta)
}
