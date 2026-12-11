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
    const paginas = Math.min(50, Math.ceil(total / 100))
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

function fechaDe(registro, ...campos) {
  for (const campo of campos) {
    if (registro?.[campo]) return registro[campo]
  }
  return ''
}

function necesitaEnriquecer(data, params = {}) {
  const rol = data?.generado_para
  if (rol === 'admin') return true
  const estados = data?.estados_facturas
  const estadosVacios =
    !estados || Object.values(estados).every((v) => Number(v ?? 0) === 0)
  const serieValida =
    Array.isArray(data?.serie_temporal) &&
    data.serie_temporal.some((p) => p && 'pendiente' in p)
  const facturacionVacia =
    !data?.facturacion ||
    (Number(data.facturacion.facturado ?? 0) === 0 &&
      Number(data.facturacion.por_facturar ?? 0) === 0 &&
      Number(data.facturacion.rechazado ?? 0) === 0)
  if (estadosVacios || !serieValida || facturacionVacia) return true
  if (params?.bodega_id && (!Array.isArray(data?.por_tipo) || data.por_tipo.length === 0)) {
    return true
  }
  return false
}

function esEstadoPendiente(estado) {
  const norm = String(estado ?? '').trim().toLowerCase()
  return norm === 'emitida' || norm === 'entregada' || norm === 'pendiente'
}

function esEstadoCompletada(estado) {
  const norm = String(estado ?? '').trim().toLowerCase()
  return norm === 'firmada' || norm === 'recibida' || norm === 'completada'
}

function esEstadoRechazada(estado) {
  return String(estado ?? '').trim().toLowerCase() === 'rechazada'
}

function construirSerieTemporal(facturas) {
  const mapa = new Map()
  for (const f of facturas) {
    const fecha = String(fechaDe(f, 'fecha_emision', 'created_at', 'creado_en', 'fecha')).slice(0, 10)
    if (!fecha) continue
    const actual = mapa.get(fecha) ?? {
      fecha,
      pendiente: 0,
      completadas: 0,
      rechazadas: 0,
    }
    if (esEstadoPendiente(f.estado)) {
      actual.pendiente += 1
    } else if (esEstadoCompletada(f.estado)) {
      actual.completadas += 1
    } else if (esEstadoRechazada(f.estado)) {
      actual.rechazadas += 1
    }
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
  } else if (rol === 'empresa') {
    consultas.push(listarTodo('/usuarios'), listarTodo('/bodegas'))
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
  if (rol === 'admin' && params.fecha_fin) {
    empresasFiltradas = empresasFiltradas.filter((e) =>
      cumpleRangoFecha(fechaDe(e, 'fecha_registro', 'created_at', 'creado_en', 'fecha'), {
        fecha_fin: params.fecha_fin,
      }),
    )
  }
  const empresaIds = new Set(empresasFiltradas.map((e) => Number(e.id)))

  const catalogoEmpresas = [
    ...empresasAll,
    ...(data.proveedores ?? []),
    ...(data.filtros_disponibles?.empresas ?? []),
  ]
  const empresaObjetivo = params.empresa_id
    ? catalogoEmpresas.find((e) => String(e.id) === String(params.empresa_id))
    : null
  const empresaObjetivoNombre = String(
    empresaObjetivo?.razon_social ?? empresaObjetivo?.nombre ?? '',
  )
    .trim()
    .toLowerCase()

  const catalogoBodegas = [
    ...(bodegasRes?.items ?? []),
    ...(data.sucursales ?? []),
    ...(data.filtros_disponibles?.bodegas ?? []),
  ]
  const bodegaObjetivo = params.bodega_id
    ? catalogoBodegas.find((b) => String(b.id) === String(params.bodega_id))
    : null
  const bodegaObjetivoNombre = String(bodegaObjetivo?.nombre ?? '').trim().toLowerCase()

  const facturasAll = (facturasRes?.items ?? []).filter((f) => {
    if (!cumpleRangoFecha(fechaDe(f, 'fecha_emision', 'created_at', 'creado_en', 'fecha'), params)) return false
    if (params.empresa_id) {
      const empFac = f.empresa_id ?? f.empresa?.id
      if (empFac != null) {
        if (String(empFac) !== String(params.empresa_id)) return false
      } else {
        const empNombre = String(f.empresa_nombre ?? f.empresa?.razon_social ?? '')
          .trim()
          .toLowerCase()
        if (!empresaObjetivoNombre || empNombre !== empresaObjetivoNombre) return false
      }
    }
    if (rol === 'admin' && params.estado && empresasAll.length && !empresaIds.has(Number(f.empresa_id))) {
      return false
    }
    if (rol !== 'admin' && params.estado) {
      if (params.estado === 'pendientes' || params.estado === 'pendiente') {
        if (!esEstadoPendiente(f.estado)) return false
      } else if (params.estado === 'completadas' || params.estado === 'completada' || params.estado === 'aceptadas') {
        if (!esEstadoCompletada(f.estado)) return false
      } else if (params.estado === 'rechazadas' || params.estado === 'rechazada') {
        if (!esEstadoRechazada(f.estado)) return false
      } else if (String(f.estado ?? '').toLowerCase() !== String(params.estado).toLowerCase()) {
        return false
      }
    }
    if (params.bodega_id) {
      const bodegaFac = f.bodega_id ?? f.bodega?.id
      if (bodegaFac != null) {
        if (String(bodegaFac) !== String(params.bodega_id)) return false
      } else {
        const nombreFac = String(f.bodega_nombre ?? f.bodega?.nombre ?? '').trim().toLowerCase()
        if (!bodegaObjetivoNombre || nombreFac !== bodegaObjetivoNombre) return false
      }
    }
    const bodUserFac = f.creado_por_id ?? f.bodeguero_id ?? f.usuario_id
    if (params.bodeguero_id && bodUserFac != null && String(bodUserFac) !== String(params.bodeguero_id)) return false
    return true
  })

  const resultado = { ...data }

  const sinRango = !params?.fecha_inicio && !params?.fecha_fin
  const estadosVacios =
    !data.estados_facturas || Object.values(data.estados_facturas).every((v) => Number(v ?? 0) === 0)
  const facturacionVacia =
    !data.facturacion ||
    (Number(data.facturacion.facturado ?? 0) === 0 &&
      Number(data.facturacion.por_facturar ?? 0) === 0 &&
      Number(data.facturacion.rechazado ?? 0) === 0)
  const hayFiltroActivo = Boolean(
    params.empresa_id || params.bodega_id || params.bodeguero_id || params.estado || params.fecha_inicio || params.fecha_fin,
  )

  if (facturasRes?.ok && (estadosVacios || !Array.isArray(data.serie_temporal) || data.serie_temporal.length === 0)) {
    const pendientesCount = facturasAll.filter((f) => esEstadoPendiente(f.estado)).length
    const completadasCount = facturasAll.filter((f) => esEstadoCompletada(f.estado)).length
    const rechazadasCount = facturasAll.filter((f) => esEstadoRechazada(f.estado)).length
    if (estadosVacios) {
      resultado.estados_facturas = {
        emitida: 0,
        pendiente: pendientesCount,
        firmada: 0,
        recibida: completadasCount,
        rechazada: rechazadasCount,
      }
    }
    const serieReal = construirSerieTemporal(facturasAll)
    const tienePendiente =
      Array.isArray(data.serie_temporal) &&
      data.serie_temporal.some((p) => p && 'pendiente' in p)
    if (
      !Array.isArray(data.serie_temporal) ||
      data.serie_temporal.length === 0 ||
      (!tienePendiente && serieReal.length > 0)
    ) {
      resultado.serie_temporal = serieReal
    }
  }

  if (facturasRes?.ok && facturacionVacia) {
    const sumarMontoPor = (predicado) =>
      facturasAll
        .filter((f) => predicado(f.estado))
        .reduce((acc, f) => acc + (Number(f.total ?? f.valor_total ?? f.monto ?? 0) || 0), 0)
    resultado.facturacion = {
      cantidad: facturasAll.length,
      facturado: sumarMontoPor(esEstadoCompletada),
      por_facturar: sumarMontoPor(esEstadoPendiente),
      rechazado: sumarMontoPor(esEstadoRechazada),
    }
  }

  if (facturasRes?.ok && (sinRango || estadosVacios || hayFiltroActivo)) {
    const pendientesCount = facturasAll.filter((f) => esEstadoPendiente(f.estado)).length
    const completadasCount = facturasAll.filter((f) => esEstadoCompletada(f.estado)).length
    const rechazadasCount = facturasAll.filter((f) => esEstadoRechazada(f.estado)).length
    if (rol === 'bodeguero') {
      const totB = facturasAll.length
      resultado.meta_turno = {
        completadas: completadasCount,
        total_asignadas: totB,
        porcentaje: totB ? Number(((completadasCount / totB) * 100).toFixed(1)) : 0,
      }
      resultado.cola_operativa = {
        por_despachar: pendientesCount,
        esperando_firma: 0,
        rechazadas: rechazadasCount,
      }
      resultado.incidencias_recientes = facturasAll
        .filter((f) => esEstadoRechazada(f.estado))
        .slice(0, 5)
        .map((f) => ({
          factura_id: f.id,
          numero_factura: f.numero ?? f.numero_factura,
          cliente: f.cliente_nombre ?? f.cliente?.nombre ?? '',
          motivo_rechazo: f.motivo_rechazo ?? f.trazabilidad?.motivo_rechazo ?? 'Rechazada en entrega',
          fecha: String(fechaDe(f, 'fecha_emision', 'created_at', 'creado_en', 'fecha')).slice(0, 10),
        }))
    }
    if (rol === 'cliente') {
      const pendientesCli = facturasAll.filter(
        (f) => f.estado === 'pendiente' || f.estado === 'entregada',
      ).length
      const aceptadasCli = facturasAll.filter(
        (f) => f.estado === 'firmada' || f.estado === 'recibida',
      ).length
      const rechazadasCli = facturasAll.filter((f) => f.estado === 'rechazada').length
      resultado.accion_requerida = { pendientes_recibir_o_firmar: pendientesCli }
      resultado.resumen_personal = { aceptadas: aceptadasCli, rechazadas: rechazadasCli }
      resultado.ultimos_movimientos = facturasAll.slice(0, 5).map((f) => ({
        factura_id: f.id,
        numero_factura: f.numero ?? f.numero_factura,
        empresa: f.empresa_nombre ?? f.empresa?.razon_social ?? '',
        estado: f.estado === 'entregada' ? 'pendiente' : f.estado,
        fecha: String(fechaDe(f, 'fecha_emision', 'created_at', 'creado_en', 'fecha')).slice(0, 10),
      }))
      if (Array.isArray(data.proveedores) && data.proveedores.length) {
        const proveedoresBase = params.empresa_id
          ? data.proveedores.filter((prov) => Number(prov.id) === Number(params.empresa_id))
          : data.proveedores
        resultado.proveedores = proveedoresBase.map((prov) => {
          const fs = facturasAll.filter((f) => {
            const empId = f.empresa_id ?? f.empresa?.id
            if (prov.id != null && empId != null) return Number(empId) === Number(prov.id)
            const empNombre = f.empresa_nombre ?? f.empresa?.razon_social
            if (prov.razon_social && empNombre) return String(empNombre) === String(prov.razon_social)
            return false
          })
          return {
            ...prov,
            total_pedidos: fs.length,
            aceptadas: fs.filter((f) => f.estado === 'firmada' || f.estado === 'recibida').length,
            rechazadas: fs.filter((f) => f.estado === 'rechazada').length,
          }
        })
      }
    }
    if (rol === 'empresa' && Array.isArray(data.sucursales) && data.sucursales.length) {
      const sucursalesBase = params.bodega_id
        ? data.sucursales.filter((suc) => Number(suc.id) === Number(params.bodega_id))
        : data.sucursales
      const conBodega = facturasAll.some(
        (f) => (f.bodega_id ?? f.bodega?.id ?? f.bodega_nombre ?? f.bodega?.nombre) != null,
      )
      if (conBodega || params.bodega_id) {
        resultado.sucursales = sucursalesBase.map((suc) => {
          const sucNombre = String(suc.nombre ?? '').trim().toLowerCase()
          const fs = facturasAll.filter((f) => {
            const fBodId = f.bodega_id ?? f.bodega?.id
            if (fBodId != null && suc.id != null) return Number(fBodId) === Number(suc.id)
            const fBodNombre = String(f.bodega_nombre ?? f.bodega?.nombre ?? '').trim().toLowerCase()
            return Boolean(sucNombre) && fBodNombre === sucNombre
          })
          const comp = fs.filter((f) => esEstadoCompletada(f.estado)).length
          const rech = fs.filter((f) => esEstadoRechazada(f.estado)).length
          const pend = fs.filter((f) => esEstadoPendiente(f.estado)).length
          return {
            ...suc,
            emitidas: fs.length,
            completadas: comp,
            pendientes: pend,
            rechazadas: rech,
            efectividad: fs.length ? Number(((comp / fs.length) * 100).toFixed(1)) : 0,
          }
        })
      }
    }
    if (rol === 'empresa' && Array.isArray(data.ranking_bodegueros) && data.ranking_bodegueros.length) {
      const sucursalesActivas = resultado.sucursales ?? data.sucursales ?? []
      const rankingBase = params.bodega_id
        ? data.ranking_bodegueros.filter((b) =>
            sucursalesActivas.some(
              (s) =>
                (b.bodega && s.nombre && String(b.bodega) === String(s.nombre)) ||
                (b.nombre && s.bodeguero && String(b.nombre) === String(s.bodeguero)),
            ),
          )
        : data.ranking_bodegueros
      const conCreador = facturasAll.some(
        (f) => (f.creado_por_id ?? f.bodeguero_id ?? f.usuario_id) != null,
      )
      if (conCreador || params.bodega_id || params.fecha_inicio || params.fecha_fin) {
        resultado.ranking_bodegueros = rankingBase.map((b) => {
          const fs = facturasAll.filter((f) => {
            const creador = f.creado_por_id ?? f.bodeguero_id ?? f.usuario_id
            if (b.id != null && creador != null) return Number(creador) === Number(b.id)
            const bodNombre = f.bodega_nombre ?? f.bodega?.nombre
            if (b.bodega && bodNombre) return String(bodNombre) === String(b.bodega)
            return false
          })
          const completadasList = fs.filter((f) => esEstadoCompletada(f.estado))
          const comp = completadasList.length
          const totalFacturado = completadasList.reduce(
            (acc, f) => acc + (Number(f.total ?? f.valor_total ?? f.monto ?? 0) || 0),
            0,
          )
          return {
            ...b,
            completadas: comp,
            total_facturado: Math.round(totalFacturado),
            efectividad: fs.length ? Number(((comp / fs.length) * 100).toFixed(1)) : 0,
          }
        }).sort(
          (a, b) =>
            ((Number(b.total_facturado) || 0) - (Number(a.total_facturado) || 0)) ||
            ((Number(b.completadas) || 0) - (Number(a.completadas) || 0)),
        )
      }
    }
    if (rol === 'empresa') {
      if (bodegasRes?.ok) {
        const bodegasScope = params.bodega_id
          ? (bodegasRes.items ?? []).filter((b) => String(b.id) === String(params.bodega_id))
          : (bodegasRes.items ?? [])
        const bodegasActivas = bodegasScope.filter(
          (b) => b.estado !== false && b.estado !== 'inactiva' && b.estado !== 0,
        ).length
        resultado.resumen_bodegas = { activas: bodegasActivas, totales: bodegasScope.length }
      }
      if (usuariosRes?.ok) {
        const bodeguerosLista = (usuariosRes.items ?? []).filter(
          (u) => normalizarRolTexto(u) === 'bodeguero',
        )
        const bodeguerosScope =
          params.bodega_id && bodegasRes?.ok
            ? bodeguerosLista.filter((u) =>
                (bodegasRes.items ?? []).some(
                  (b) =>
                    String(b.id) === String(params.bodega_id) &&
                    String(b.bodeguero_id) === String(u.id),
                ),
              )
            : bodeguerosLista
        const bodeguerosActivos = bodeguerosScope.filter(
          (u) => u.estado !== false && u.estado !== 0 && u.estado !== 'inactivo',
        ).length
        resultado.resumen_bodegueros = {
          activos: bodeguerosActivos,
          totales: bodeguerosScope.length,
        }
      }
    }
    if (
      (rol === 'bodeguero' || rol === 'empresa') &&
      (params.bodega_id || params.estado || !Array.isArray(data.por_tipo) || data.por_tipo.length === 0)
    ) {
      const completadasParaProductos = facturasAll.filter((f) => esEstadoCompletada(f.estado))
      let facturasConDetalle = completadasParaProductos.filter(
        (f) => Array.isArray(f.detalle) && f.detalle.length > 0,
      )
      if (facturasConDetalle.length === 0 && completadasParaProductos.length > 0) {
        const muestra = completadasParaProductos.slice(0, 25)
        const detalles = await Promise.all(
          muestra.map((f) => api.get(`/facturas/${f.id}`).then((r) => r.data).catch(() => null)),
        )
        facturasConDetalle = detalles.filter((f) => Array.isArray(f?.detalle) && f.detalle.length > 0)
      }

      const tiposRes = facturasConDetalle.length > 0 ? await listarTodo('/tipos') : { items: [] }
      const mapaNombreTipo = new Map(
        (tiposRes.items ?? []).map((t) => [Number(t.id), t.nombre]),
      )

      const conteoProductos = new Map()
      for (const f of facturasConDetalle) {
        for (const linea of f.detalle ?? []) {
          const nombre = String(
            linea.descripcion ||
              linea.tipo_nombre ||
              linea.tipo?.nombre ||
              mapaNombreTipo.get(Number(linea.tipo_id)) ||
              'Producto',
          ).trim()
          const qty = Math.max(0, Number(linea.cantidad ?? 0) || 0)
          const monto = Math.max(
            0,
            Number(
              linea.total_linea ??
                linea.subtotal ??
                (qty * (Number(linea.precio_unitario ?? 0) || 0)),
            ) || 0,
          )
          const prev = conteoProductos.get(nombre) ?? { cantidad: 0, monto: 0 }
          conteoProductos.set(nombre, { cantidad: prev.cantidad + qty, monto: prev.monto + monto })
        }
      }
      const ordenados = Array.from(conteoProductos.entries())
        .map(([nombre, v]) => ({ nombre, cantidad: v.cantidad, monto: Math.round(v.monto) }))
        .sort((a, b) => (b.monto - a.monto) || (b.cantidad - a.cantidad))
        .slice(0, 6)
      const totalMonto = ordenados.reduce((a, b) => a + b.monto, 0)
      const totalCant = ordenados.reduce((a, b) => a + b.cantidad, 0) || 1
      if (ordenados.length > 0) {
        resultado.por_tipo = ordenados.map((item) => ({
          nombre: item.nombre,
          cantidad: item.cantidad,
          monto: item.monto,
          porcentaje: Number(
            (((totalMonto > 0 ? item.monto : item.cantidad) / (totalMonto > 0 ? totalMonto : totalCant)) * 100).toFixed(1),
          ),
        }))
      } else {
        resultado.por_tipo = []
      }
    }
  }

  if (rol === 'admin') {
    const usuarioActivo = (u) => u.estado !== false && u.estado !== 0 && u.estado !== 'inactivo'
    const usuariosScope = (usuariosRes?.items ?? []).filter((u) => {
      if (
        params.fecha_fin &&
        !cumpleRangoFecha(fechaDe(u, 'created_at', 'creado_en', 'fecha_registro', 'fecha'), {
          fecha_fin: params.fecha_fin,
        })
      ) {
        return false
      }
      if (!params.empresa_id && !params.estado) return true
      if (u.empresa_id != null && empresasAll.length) return empresaIds.has(Number(u.empresa_id))
      return !params.empresa_id
    })
    const usuariosAll = usuariosScope.filter(usuarioActivo)

    const bodegasAll = (bodegasRes?.items ?? []).filter((b) => {
      if (
        params.fecha_fin &&
        !cumpleRangoFecha(fechaDe(b, 'created_at', 'creado_en', 'fecha_registro', 'fecha'), {
          fecha_fin: params.fecha_fin,
        })
      ) {
        return false
      }
      if (!params.empresa_id && !params.estado) return true
      if (empresasAll.length) return empresaIds.has(Number(b.empresa_id))
      return !params.empresa_id || String(b.empresa_id) === String(params.empresa_id)
    })

    const rolesPrev = data.plataforma?.usuarios_por_rol ?? data.gobernanza?.usuarios_por_rol ?? {}
    const usuariosPorRol = usuariosRes?.ok
      ? {
          admin: usuariosScope.filter((u) => normalizarRolTexto(u) === 'admin').length,
          empresa: usuariosScope.filter((u) => normalizarRolTexto(u) === 'empresa').length,
          bodeguero: usuariosScope.filter((u) => normalizarRolTexto(u) === 'bodeguero').length,
          cliente: usuariosScope.filter((u) => normalizarRolTexto(u) === 'cliente').length,
        }
      : {
          admin: Number(rolesPrev.admin ?? 0),
          empresa: Number(rolesPrev.empresa ?? data.gobernanza?.empresas_activas ?? 0),
          bodeguero: Number(rolesPrev.bodeguero ?? 0),
          cliente: Number(rolesPrev.cliente ?? data.gobernanza?.clientes_globales ?? 0),
        }

    const usuariosTotal = usuariosRes?.ok
      ? usuariosScope.length
      : Number(data.plataforma?.usuarios_total ?? (usuariosPorRol.admin + usuariosPorRol.empresa + usuariosPorRol.bodeguero + usuariosPorRol.cliente))
    const usuariosActivos = usuariosRes?.ok ? usuariosAll.length : usuariosTotal
    const usuariosInactivos = Math.max(0, usuariosTotal - usuariosActivos)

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

    resultado.gobernanza = {
      ...(data.gobernanza ?? {}),
      empresas_activas: empresasActivas,
      empresas_pendientes: empresasPendientes,
      empresas_suspendidas_rechazadas: empresasSusp,
      clientes_globales: data.gobernanza?.clientes_globales ?? 0,
      volumen_facturas: totalFacturas,
    }

    resultado.plataforma = {
      ...(data.plataforma ?? {}),
      usuarios_total: usuariosTotal,
      usuarios_activos: usuariosActivos,
      usuarios_inactivos: usuariosInactivos,
      usuarios_por_rol: usuariosPorRol,
      bodegas_activas: bodegasActivas,
      bodegas_totales: bodegasTotales,
      empresas_activas: empresasActivas,
      empresas_pendientes: empresasPendientes,
      empresas_suspendidas_rechazadas: empresasSusp,
      total_facturas: totalFacturas,
    }

    if (empresasRes?.ok && facturasRes?.ok) {
      resultado.ranking_empresas = empresasFiltradas.map((emp) => {
        const facs = facturasAll.filter((f) => Number(f.empresa_id) === Number(emp.id))
        const completadas = facs.filter((f) => esEstadoCompletada(f.estado))
        const noRechazadas = facs.filter((f) => !esEstadoRechazada(f.estado))
        const totalFacturado = completadas.reduce(
          (acc, f) => acc + (Number(f.total ?? f.valor_total ?? f.monto ?? 0) || 0),
          0,
        )
        const bds = bodegasAll.filter((b) => Number(b.empresa_id) === Number(emp.id)).length
        return {
          id: emp.id,
          razon_social: emp.razon_social,
          bodegas: bds,
          facturas: noRechazadas.length,
          completadas: completadas.length,
          total_facturado: Math.round(totalFacturado),
          efectividad: noRechazadas.length
            ? Number(((completadas.length / noRechazadas.length) * 100).toFixed(1))
            : 0,
        }
      })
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
  const response = await api.get('/estadisticas/resumen', {
    params: { agrupar_por: 'mes', ...params },
  })
  return enriquecerDesdeRecursos(response.data, params)
}

export default { getResumen }
