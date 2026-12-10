/** Helpers puros del módulo de facturas. No usan Vue ni llaman a la API. */

export const ESTADOS = ['pendiente', 'completada', 'rechazada']

export function esPendienteFactura(estado) {
  const norm = String(estado ?? '').trim().toLowerCase()
  return norm === 'pendiente' || norm === 'entregada' || norm === 'emitida'
}

export const COLUMNAS = [
  { key: 'numero', label: 'Número' },
  { key: 'tipo_factura', label: 'Tipo' },
  { key: 'cliente_nombre', label: 'Cliente / Destino' },
  { key: 'estado', label: 'Estado' },
  { key: 'fecha_emision', label: 'Emisión' },
  { key: 'total', label: 'Total' },
]

export function etiquetaEstado(estado) {
  const norm = String(estado ?? '').trim().toLowerCase()
  if (norm === 'emitida' || norm === 'entregada' || norm === 'pendiente') return 'Pendiente'
  if (norm === 'firmada' || norm === 'recibida' || norm === 'completada') return 'Completada'
  if (norm === 'rechazada') return 'Rechazada'
  return estado ?? ''
}

export function estadosPara() {
  return ESTADOS.map((estado) => ({
    value: estado,
    label: etiquetaEstado(estado),
  }))
}

/** El backend filtra por token; esto solo evita mostrar filas ajenas si vienen en la respuesta. */
export function creadorDe(fila) {
  const valor = fila?.creado_por_id ?? fila?.creada_por_id
  const numero = Number(valor)
  return Number.isFinite(numero) && numero > 0 ? numero : null
}

export function normalizarFormaPago(valor) {
  return valor === 'crédito' ? 'credito' : valor ?? ''
}

/** Traduce la respuesta del backend al modelo que espera FacturaForm. */
export function aFormModel(factura) {
  const esTraslado = factura.tipo_factura === 'traslado' || Boolean(factura.bodega_destino_id)
  return {
    tipo_factura: esTraslado ? 'traslado' : 'venta',
    cliente_nombre: factura.cliente_nombre ?? factura.adquiriente?.nombre ?? '',
    cliente_documento: factura.cliente_documento ?? factura.adquiriente?.numero_documento ?? '',
    cliente_telefono: factura.cliente_telefono ?? factura.adquiriente?.telefono ?? '',
    cliente_correo: factura.cliente_correo ?? factura.adquiriente?.correo ?? '',
    bodega_id: factura.bodega?.id ?? factura.bodega_id ?? '',
    bodega_destino_id: factura.bodega_destino?.id ?? factura.bodega_destino_id ?? '',
    forma_pago: normalizarFormaPago(factura.forma_pago),
    medio_pago: factura.medio_pago ?? '',
    fecha_vencimiento: factura.fecha_vencimiento?.slice(0, 10) ?? '',
    observaciones: factura.observaciones ?? '',
    detalle: (factura.detalle ?? []).map((linea) => ({
      tipo_id: linea.tipo_id ?? '',
      descripcion: linea.descripcion,
      unidad_medida: linea.unidad_medida ?? '',
      cantidad: linea.cantidad,
      precio_unitario: linea.precio_unitario,
      descuento_porcentaje: linea.descuento_porcentaje,
      iva_porcentaje: linea.iva_porcentaje,
    })),
  }
}

export function mensajeCreacion(creada) {
  return creada.numero
    ? `Factura creada. La ${creada.numero} ya está en la lista.`
    : 'Factura creada. Ya está en la lista.'
}
