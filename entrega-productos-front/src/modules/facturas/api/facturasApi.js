import api from '../../../shared/api/clienteHttp'
import { createCrudResource } from '../../catalogos/api/crudApi'
import { coincideBusqueda } from '../../../shared/utils/normalizarBusqueda'
import { mockBuscarClientes, mockFacturaAction, mockList, wait } from '../../../shared/api/datosDemo'
import { resolveApiModes } from '../../../shared/config/modosApi'
import { abrirPdfNativo, esPlataformaNativa } from '../utils/abrirPdfMovil'

const USE_MOCKS = resolveApiModes().facturasMocks
const FIRMA_PREFIX = 'data:image/png;base64,'

/** Peticiones de bajo nivel: se exportan para poder probarlas sin mocks. */
export function postAccion(id, path, body) {
  return api.post(`/facturas/${id}/${path}`, body).then((response) => response.data)
}

export function getFacturaPdf(id) {
  return api.get(`/facturas/${id}/pdf`, { responseType: 'blob' })
}

/** Clientes activos para el selector de facturas (admin y bodeguero). */
export function listClientes(params = {}) {
  if (USE_MOCKS) return mockList('facturasClientes', params)
  return api.get('/facturas/clientes', { params }).then((response) => response.data)
}

/**
 * Búsqueda de clientes para facturar. Contrato acordado:
 * `GET /clientes/buscar?q=&page=&limit=` con `q` obligatorio (mínimo 3
 * caracteres); busca por nombre, documento y correo.
 */
/** Bodegas activas disponibles como destino de un traslado desde `bodegaId`. */
export function listBodegasDestino(bodegaId) {
  if (USE_MOCKS) return mockList('bodegas', { page: 1, limit: 100, estado: true })
  return api
    .get('/facturas/bodegas-destino', { params: { bodega_id: bodegaId } })
    .then((response) => response.data)
}

export function buscarClientes(q, params = {}) {
  if (USE_MOCKS) return mockBuscarClientes(q)
  return api
    .get('/clientes/buscar', { params: { q, page: 1, limit: 20, ...params } })
    .then((response) => response.data)
}

/** Valida la firma igual que el backend: prefijo, base64 y tamaño. */
export function validateFirma(dataUrl, maxSizeKb = 500) {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith(FIRMA_PREFIX)) {
    return 'La firma debe ser una imagen PNG (data:image/png;base64,...).'
  }

  const base64 = dataUrl.slice(FIRMA_PREFIX.length)
  if (!base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 !== 0) {
    return 'La firma no tiene un formato base64 válido.'
  }

  if (dataUrl.length > maxSizeKb * 1024) {
    return `La firma supera los ${maxSizeKb} KB.`
  }

  return ''
}

/** Lee el nombre de archivo del header Content-Disposition. */
export function filenameFromDisposition(disposition, fallback = 'factura.pdf') {
  const match = String(disposition || '').match(/filename="?([^";]+)"?/i)
  return match?.[1]?.trim() || fallback
}

/** Crea el <a> temporal que dispara la descarga en el navegador. */
export function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const PATCHES = {
  entregar: { estado: 'pendiente' },
  aceptar: { estado: 'firmada' },
  rechazar: { estado: 'rechazada' },
  recibir: { estado: 'recibida' },
}

async function accion(id, path, body) {
  if (USE_MOCKS) {
    await wait()
    // El demo guarda también el motivo del rechazo para verlo en el detalle.
    const patch = { ...PATCHES[path] }
    if (path === 'rechazar') patch.motivo_rechazo = body?.motivo_rechazo
    return mockFacturaAction(id, patch)
  }
  return postAccion(id, path, body)
}

const baseFacturasCrud = createCrudResource('facturas', { mocks: USE_MOCKS })

function normalizarFacturaEstado(factura) {
  if (!factura || typeof factura !== 'object') return factura
  if (factura.estado === 'entregada') return { ...factura, estado: 'pendiente' }
  return factura
}

function coincideBusquedaFactura(factura, qTexto) {
  return coincideBusqueda(
    [
      factura?.numero,
      factura?.numero_factura,
      factura?.cliente_nombre,
      factura?.cliente?.nombre,
      factura?.empresa_nombre,
      factura?.empresa?.razon_social,
    ],
    qTexto,
  )
}

async function listarTodasSinBusqueda(params = {}) {
  const sinQ = { ...params }
  delete sinQ.q
  const primera = await baseFacturasCrud.list({ ...sinQ, page: 1, limit: 100 })
  const items = [...(primera?.data ?? [])]
  const total = Number(primera?.total ?? items.length)
  const paginas = Math.min(20, Math.ceil(total / 100))
  if (paginas > 1) {
    const resto = await Promise.all(
      Array.from({ length: paginas - 1 }, (_, i) =>
        baseFacturasCrud.list({ ...sinQ, page: i + 2, limit: 100 }).then((r) => r?.data ?? []).catch(() => []),
      ),
    )
    for (const lote of resto) items.push(...lote)
  }
  return items.map(normalizarFacturaEstado)
}

function coincideTipoFactura(row, tipo) {
  if (!tipo) return true
  const esTraslado = row?.tipo_factura === 'traslado' || Boolean(row?.bodega_destino_id)
  return tipo === 'traslado' ? esTraslado : !esTraslado
}

export const facturasApi = {
  ...baseFacturasCrud,

  async list(params = {}) {
    const esFiltroPendiente = params.estado === 'pendiente' || params.estado === 'entregada'
    const qTexto = String(params.q ?? '').trim()
    const tipoFiltro = String(params.tipo_factura ?? '').trim()

    if (USE_MOCKS || !esFiltroPendiente) {
      const res = await baseFacturasCrud.list(params)
      const data = (res?.data ?? []).map(normalizarFacturaEstado)
      const falloFiltroTipo = Boolean(!USE_MOCKS && tipoFiltro && data.some((f) => !coincideTipoFactura(f, tipoFiltro)))
      if ((!USE_MOCKS && qTexto && data.length === 0) || falloFiltroTipo) {
        const todas = await listarTodasSinBusqueda(params)
        const filtradas = todas.filter(
          (f) =>
            (!qTexto || coincideBusquedaFactura(f, qTexto)) &&
            coincideTipoFactura(f, tipoFiltro),
        )
        const page = Number(params.page ?? 1)
        const limit = Number(params.limit ?? 10)
        return {
          data: filtradas.slice((page - 1) * limit, page * limit),
          total: filtradas.length,
          page,
          limit,
        }
      }
      return { ...res, data }
    }

    // Compatibilidad con backend real: intenta con `pendiente` y respalda con `entregada`.
    try {
      const res = await baseFacturasCrud.list({ ...params, estado: 'pendiente' })
      if ((res?.data?.length ?? 0) > 0) {
        const data = res.data.map(normalizarFacturaEstado)
        if (tipoFiltro && data.some((f) => !coincideTipoFactura(f, tipoFiltro))) {
          const filtradas = data.filter((f) => coincideTipoFactura(f, tipoFiltro))
          return { ...res, data: filtradas, total: filtradas.length }
        }
        return { ...res, data }
      }
    } catch {
      // Si el backend aún rechaza `pendiente` (422), probamos `entregada`.
    }
    const resFallback = await baseFacturasCrud.list({ ...params, estado: 'entregada' })
    const dataFallback = (resFallback?.data ?? []).map(normalizarFacturaEstado)
    if (tipoFiltro && dataFallback.some((f) => !coincideTipoFactura(f, tipoFiltro))) {
      const filtradas = dataFallback.filter((f) => coincideTipoFactura(f, tipoFiltro))
      return { ...resFallback, data: filtradas, total: filtradas.length }
    }
    return { ...resFallback, data: dataFallback }
  },

  async get(id) {
    const res = await baseFacturasCrud.get(id)
    return normalizarFacturaEstado(res)
  },

  listClientes,
  listBodegasDestino,
  buscarClientes,

  entregar(id) {
    return accion(id, 'entregar')
  },

  aceptar(id, firma) {
    const body = firma ? { firma } : undefined
    return USE_MOCKS ? accion(id, 'aceptar', body) : accion(id, 'completar', body)
  },

  // Contrato migrado: el rechazo viaja con `motivo_rechazo` (10 a 255).
  rechazar(id, motivo) {
    return accion(id, 'rechazar', { motivo_rechazo: motivo })
  },

  recibir(id, firma) {
    const body = firma ? { firma } : undefined
    return USE_MOCKS ? accion(id, 'recibir', body) : accion(id, 'completar', body)
  },

  async obtenerPdfUrl(id, numero = 'factura') {
    if (USE_MOCKS) return { url: '', filename: `${numero}.pdf`, isMock: true }
    const response = await getFacturaPdf(id)
    const filename = filenameFromDisposition(
      response.headers['content-disposition'],
      `${numero}.pdf`,
    )
    const blob = new Blob([response.data], { type: 'application/pdf' })
    const url = typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(blob) : ''
    return { url, filename, isMock: false }
  },

  async descargarPdf(id, numero = 'factura') {
    if (USE_MOCKS) return `${numero}.pdf`

    const response = await getFacturaPdf(id)
    const filename = filenameFromDisposition(
      response.headers['content-disposition'],
      `${numero}.pdf`,
    )
    if (esPlataformaNativa()) {
      await abrirPdfNativo(response.data, filename)
    } else {
      triggerDownload(response.data, filename)
    }
    return filename
  },
}

export default facturasApi
