import api from '../../../shared/api/clienteHttp'
import { mockResumenEstadisticas } from '../../../shared/api/datosDemo'
import { resolveApiModes } from '../../../shared/config/modosApi'

const { catalogsMocks } = resolveApiModes()

function extraerLista(res) {
  if (!res) return []
  if (Array.isArray(res)) return res
  if (Array.isArray(res.data)) return res.data
  if (Array.isArray(res.items)) return res.items
  return []
}

function normalizarRolTexto(usuario) {
  const directo = String(
    usuario?.rol?.nombre ?? usuario?.rol ?? usuario?.rol_nombre ?? usuario?.role ?? '',
  )
    .trim()
    .toLowerCase()
  if (directo) return directo
  if (Array.isArray(usuario?.roles) && usuario.roles.length) {
    return String(usuario.roles[0]?.nombre ?? usuario.roles[0] ?? '').trim().toLowerCase()
  }
  const mapaRoles = { 1: 'admin', 2: 'bodeguero', 3: 'cliente', 4: 'empresa' }
  return mapaRoles[Number(usuario?.rol_id)] ?? ''
}

async function listarTodo(endpoint) {
  try {
    const primera = await api.get(endpoint, { params: { page: 1, limit: 100 } }).then((r) => r.data)
    const items = [...extraerLista(primera)]
    const total = Number(primera?.total ?? items.length)
    const paginas = Math.min(10, Math.ceil(total / 100))
    if (paginas > 1) {
      const resto = await Promise.all(
        Array.from({ length: paginas - 1 }, (_, i) =>
          api.get(endpoint, { params: { page: i + 2, limit: 100 } }).then((r) => extraerLista(r.data)).catch(() => []),
        ),
      )
      for (const lote of resto) items.push(...lote)
    }
    return { ok: true, items, total }
  } catch {
    return { ok: false, items: [], total: 0 }
  }
}

function cumpleRangoFecha(fechaValor, params) {
  if (!params?.fecha_inicio && !params?.fecha_fin) return true
  if (!fechaValor) return true
  const fecha = String(fechaValor).slice(0, 10)
  if (params.fecha_inicio && fecha < params.fecha_inicio) return false
  if (params.fecha_fin && fecha > params.fecha_fin) return false
  return true
}

function necesitaEnriquecer(data, params = {}) {
  const sinRango = !params?.fecha_inicio && !params?.fecha_fin
  if (sinRango) return true
  const rol = data?.generado_para
  const plat = data?.plataforma
  const estados = data?.estados_facturas
  const faltaEstados = !estados || Object.values(estados).every((v) => Number(v ?? 0) === 0)
  if (rol === 'admin') {
    const roles = plat?.usuarios_por_rol
    const faltaBodeguero = !roles || roles.bodeguero == null
    const faltaBodegas = plat?.bodegas_totales == null || plat?.bodegas_activas == null
    return faltaBodeguero || faltaBodegas || faltaEstados || plat?.total_facturas == null
  }
  return faltaEstados
}

function construirSerieTemporal(facturas) {
  const mapa = new Map()
  for (const f of facturas) {
    const fecha = String(f.fecha_emision ?? f.created_at ?? f.fecha ?? '').slice(0, 10)
    if (!fecha) continue
    const actual = mapa.get(fecha) ?? { fecha, completadas: 0, rechazadas: 0 }
    if (f.estado === 'firmada' || f.estado === 'recibida') actual.completadas += 1
    else if (f.estado === 'rechazada') actual.rechazadas += 1
    mapa.set(fecha, actual)
  }
  return Array.from(mapa.values()).sort((a, b) => a.fecha.localeCompare(b.fecha))
}

async function enriquecerDesdeRecursos(data, params = {}) {
  if (!data || !necesitaEnriquecer(data, params)) return data

  const rol = data.generado_para
  const consultas = [listarTodo('/facturas')]
  if (rol === 'admin') {
    consultas.push(listarTodo('/usuarios'), listarTodo('/bodegas'), listarTodo('/empresas'))
  }

  const [facturasRes, usuariosRes, bodegasRes, empresasRes] = await Promise.all(consultas)

  const empresasAll = empresasRes?.items ?? []
  let empresasFiltradas = empresasAll
  if (params.empresa_id) {
    empresasFiltradas = empresasFiltradas.filter((e) => String(e.id) === String(params.empresa_id))
  }
  if (params.estado && rol === 'admin') {
    empresasFiltradas = empresasFiltradas.filter((e) => String(e.estado) === String(params.estado))
  }
  const empresaIds = new Set(empresasFiltradas.map((e) => Number(e.id)))

  const facturasAll = (facturasRes?.items ?? []).filter((f) => {
    if (!cumpleRangoFecha(f.fecha_emision ?? f.created_at ?? f.fecha, params)) return false
    if (params.empresa_id && String(f.empresa_id) !== String(params.empresa_id)) return false
    if (rol === 'admin' && params.estado && empresasAll.length && !empresaIds.has(Number(f.empresa_id))) {
      return false
    }
    if (rol !== 'admin' && params.estado) {
      const est = f.estado === 'entregada' ? 'pendiente' : f.estado
      if (params.estado === 'pendientes' || params.estado === 'pendiente') {
        if (est !== 'pendiente' && est !== 'emitida') return false
      } else if (params.estado === 'completadas' || params.estado === 'aceptadas') {
        if (est !== 'firmada' && est !== 'recibida') return false
      } else if (params.estado === 'rechazadas' || params.estado === 'rechazada') {
        if (est !== 'rechazada') return false
      } else if (est !== params.estado) {
        return false
      }
    }
    if (params.bodega_id && String(f.bodega_id) !== String(params.bodega_id)) return false
    return true
  })

  const resultado = { ...data }

  const sinRango = !params?.fecha_inicio && !params?.fecha_fin
  const estadosVacios =
    !data.estados_facturas || Object.values(data.estados_facturas).every((v) => Number(v ?? 0) === 0)

  if (facturasRes?.ok && (sinRango || estadosVacios)) {
    const contar = (est) =>
      facturasAll.filter((f) => (f.estado === 'entregada' ? 'pendiente' : f.estado) === est).length
    resultado.estados_facturas = {
      emitida: contar('emitida'),
      pendiente: contar('pendiente'),
      firmada: contar('firmada'),
      recibida: contar('recibida'),
      rechazada: contar('rechazada'),
    }
    const serieReal = construirSerieTemporal(facturasAll)
    if (serieReal.length > 0 && (sinRango || !Array.isArray(data.serie_temporal) || data.serie_temporal.length === 0)) {
      resultado.serie_temporal = serieReal
    }
    const sumarMonto = (estados) =>
      facturasAll
        .filter((f) => estados.includes(f.estado === 'entregada' ? 'pendiente' : f.estado))
        .reduce((acc, f) => acc + (Number(f.total ?? f.valor_total ?? f.monto ?? 0) || 0), 0)
    resultado.facturacion = {
      cantidad: facturasAll.length,
      facturado: sumarMonto(['firmada', 'recibida']),
      por_facturar: sumarMonto(['emitida', 'pendiente']),
      rechazado: sumarMonto(['rechazada']),
    }
  }

  if (rol === 'admin') {
    const usuariosAll = (usuariosRes?.items ?? []).filter((u) => {
      if (!params.empresa_id && !params.estado) return true
      if (u.empresa_id != null && empresasAll.length) return empresaIds.has(Number(u.empresa_id))
      return !params.empresa_id
    })

    const bodegasAll = (bodegasRes?.items ?? []).filter((b) => {
      if (!params.empresa_id && !params.estado) return true
      if (empresasAll.length) return empresaIds.has(Number(b.empresa_id))
      return !params.empresa_id || String(b.empresa_id) === String(params.empresa_id)
    })

    const rolesPrev = data.plataforma?.usuarios_por_rol ?? data.gobernanza?.usuarios_por_rol ?? {}
    const usuariosPorRol = usuariosRes?.ok
      ? {
          admin: usuariosAll.filter((u) => normalizarRolTexto(u) === 'admin').length,
          empresa: usuariosAll.filter((u) => normalizarRolTexto(u) === 'empresa').length,
          bodeguero: usuariosAll.filter((u) => normalizarRolTexto(u) === 'bodeguero').length,
          cliente: usuariosAll.filter((u) => normalizarRolTexto(u) === 'cliente').length,
        }
      : {
          admin: Number(rolesPrev.admin ?? 0),
          empresa: Number(rolesPrev.empresa ?? data.gobernanza?.empresas_activas ?? 0),
          bodeguero: Number(rolesPrev.bodeguero ?? 0),
          cliente: Number(rolesPrev.cliente ?? data.gobernanza?.clientes_globales ?? 0),
        }

    const usuariosTotal =
      usuariosPorRol.admin + usuariosPorRol.empresa + usuariosPorRol.bodeguero + usuariosPorRol.cliente

    const rankingBodegas = Array.isArray(data.ranking_empresas)
      ? data.ranking_empresas.reduce((acc, r) => acc + Number(r.bodegas ?? 0), 0)
      : 0

    const bodegasActivas = bodegasRes?.ok
      ? bodegasAll.filter((b) => b.estado !== false && b.estado !== 'inactiva' && b.estado !== 0).length
      : Number(data.plataforma?.bodegas_activas ?? rankingBodegas)
    const bodegasTotales = bodegasRes?.ok
      ? bodegasAll.length
      : Number(data.plataforma?.bodegas_totales ?? (data.plataforma?.bodegas_activas ?? rankingBodegas))

    const empresasActivas = empresasRes?.ok
      ? empresasFiltradas.filter((e) => e.estado === 'activa').length
      : Number(data.plataforma?.empresas_activas ?? data.gobernanza?.empresas_activas ?? 0)
    const empresasPendientes = empresasRes?.ok
      ? empresasFiltradas.filter((e) => e.estado === 'pendiente').length
      : Number(data.plataforma?.empresas_pendientes ?? data.gobernanza?.empresas_pendientes ?? 0)
    const empresasSusp = empresasRes?.ok
      ? empresasFiltradas.filter((e) => e.estado === 'suspendida' || e.estado === 'rechazada').length
      : Number(data.plataforma?.empresas_suspendidas_rechazadas ?? data.gobernanza?.empresas_suspendidas_rechazadas ?? 0)

    const totalFacturas = facturasRes?.ok
      ? facturasAll.length
      : Number(data.plataforma?.total_facturas ?? data.gobernanza?.volumen_facturas ?? 0)

    resultado.plataforma = {
      ...(data.plataforma ?? {}),
      usuarios_total: usuariosTotal,
      usuarios_por_rol: usuariosPorRol,
      bodegas_activas: bodegasActivas,
      bodegas_totales: bodegasTotales,
      empresas_activas: empresasActivas,
      empresas_pendientes: empresasPendientes,
      empresas_suspendidas_rechazadas: empresasSusp,
      total_facturas: totalFacturas,
    }
  }

  return resultado
}

/**
 * Resumen del panel de estadísticas.
 * Un solo endpoint: el backend decide qué secciones devolver según el token.
 * En modo demo (y en tests) respondemos con datos falsos por rol; en modo real
 * completamos desde los recursos si el backend aún no devuelve todos los desgloses.
 */
export async function getResumen(params = {}) {
  if (catalogsMocks) return mockResumenEstadisticas(params)
  const response = await api.get('/estadisticas/resumen', { params })
  return enriquecerDesdeRecursos(response.data, params)
}

export default { getResumen }
