import api from '../../../shared/api/clienteHttp'
import { mockList, mockGet, mockCreate, mockUpdate, mockRemove } from '../../../shared/api/datosDemo'
import { resolveApiModes } from '../../../shared/config/modosApi'
import { coincideBusqueda } from '../../../shared/utils/normalizarBusqueda'

const { catalogsMocks } = resolveApiModes()

/**
 * Fábrica de funciones CRUD para un recurso.
 * Devuelve siempre los datos ya parseados (response.data),
 * con la forma acordada: { data, total, page, limit } en listados.
 */
export function createCrudResource(resource, options = {}) {
  // Facturas puede forzar mocks con { mocks: true } mientras no exista la API.
  const USE_MOCKS = options.mocks ?? catalogsMocks

  return {
    async list(params = {}) {
      if (USE_MOCKS) return mockList(resource, params)
      const data = await api.get(`/${resource}`, { params }).then((response) => response.data)
      const qTexto = String(params.q ?? '').trim()
      if (!qTexto || (data?.data?.length ?? 0) > 0) return data

      try {
        const sinQ = { ...params }
        delete sinQ.q
        const primera = await api.get(`/${resource}`, { params: { ...sinQ, page: 1, limit: 100 } }).then((r) => r.data)
        const items = [...(primera?.data ?? [])]
        const total = Number(primera?.total ?? items.length)
        const paginas = Math.min(20, Math.ceil(total / 100))
        if (paginas > 1) {
          const resto = await Promise.all(
            Array.from({ length: paginas - 1 }, (_, i) =>
              api
                .get(`/${resource}`, { params: { ...sinQ, page: i + 2, limit: 100 } })
                .then((r) => r.data?.data ?? [])
                .catch(() => []),
            ),
          )
          for (const lote of resto) items.push(...lote)
        }
        const filtrados = items.filter((item) => coincideBusqueda(item, qTexto))
        const page = Number(params.page ?? 1)
        const limit = Number(params.limit ?? 10)
        return {
          data: filtrados.slice((page - 1) * limit, page * limit),
          total: filtrados.length,
          page,
          limit,
        }
      } catch {
        return data
      }
    },
    get(id) {
      if (USE_MOCKS) return mockGet(resource, id)
      return api.get(`/${resource}/${id}`).then((response) => response.data)
    },
    create(payload) {
      if (USE_MOCKS) return mockCreate(resource, payload)
      return api.post(`/${resource}`, payload).then((response) => response.data)
    },
    update(id, payload) {
      if (USE_MOCKS) return mockUpdate(resource, id, payload)
      return api.put(`/${resource}/${id}`, payload).then((response) => response.data)
    },
    remove(id) {
      if (USE_MOCKS) return mockRemove(resource, id)
      return api.delete(`/${resource}/${id}`).then((response) => response.data)
    },
    cambiarEstado(id, estado) {
      if (USE_MOCKS) return mockUpdate(resource, id, { estado: Boolean(estado) })
      return api
        .patch(`/${resource}/${id}/estado`, { estado: Boolean(estado) })
        .then((response) => response.data)
    },
  }
}
