import { computed, onMounted, ref, watch } from 'vue'
import facturasApi, { validateFirma } from '../api/facturasApi'
import bodegasApi from '../../gestion/api/bodegasApi'
import tiposApi from '../../gestion/api/tiposApi'
import { getErrorMessage, getFieldErrors } from '../../../shared/api/clienteHttp'
import { notificarCambioPlataforma } from '../../../shared/utils/eventosPlataforma'
import { tienePermiso } from '../../../shared/config/reglasPermisos'
import { useAuthStore } from '../../autenticacion/store/autenticacionStore'
import { empresaParams, useEmpresaFiltro } from '../../empresas/composables/useEmpresaFiltro'
import {
  COLUMNAS,
  aFormModel,
  creadorDe,
  estadosPara,
  mensajeCreacion,
} from '../utils/formatoFacturas'
import { esPlataformaNativa } from '../utils/abrirPdfMovil'

/**
 * Estado y acciones de la pantalla de facturas. La vista solo dibuja y conecta
 * el listado con los formularios y modales.
 */
export function useFacturas() {
  const auth = useAuthStore()
  const { esAdmin, empresaId, empresaOpciones } = useEmpresaFiltro()

  const canCreate = computed(() => tienePermiso(auth.permisos, auth.role, 'facturas', 'create'))
  const canEdit = computed(() => tienePermiso(auth.permisos, auth.role, 'facturas', 'edit'))
  const canDelete = computed(() => tienePermiso(auth.permisos, auth.role, 'facturas', 'delete'))
  const canRechazar = computed(() => tienePermiso(auth.permisos, auth.role, 'facturas', 'rechazar'))
  const canAceptar = computed(() => tienePermiso(auth.permisos, auth.role, 'facturas', 'aceptar'))
  const canRecibir = computed(
    () =>
      tienePermiso(auth.permisos, auth.role, 'facturas', 'rechazar') ||
      tienePermiso(auth.permisos, auth.role, 'facturas', 'recibir'),
  )
  const canPdf = computed(() => tienePermiso(auth.permisos, auth.role, 'facturas', 'pdf'))
  const esCliente = computed(() => auth.role === 'cliente')
  const esBodeguero = computed(() => auth.role === 'bodeguero')
  const idUsuario = computed(() => Number(auth.user?.id) || null)

  // El emisor es la empresa: el listado trae `empresa_nombre` y se muestra al
  // admin y al cliente (los únicos que pueden ver facturas de varias empresas).
  const columns = computed(() => {
    const base = [...COLUMNAS]
    if (esAdmin.value || esCliente.value) {
      base.splice(1, 0, { key: 'empresa_nombre', label: 'Empresa' })
    }
    return base
  })

  const estadoOptions = computed(() =>
    estadosPara(esCliente.value, {
      esAdmin: esAdmin.value,
      esEmpresa: auth.role === 'empresa',
      canCreate: canCreate.value,
      canEdit: canEdit.value,
      canDelete: canDelete.value,
      canAceptar: canAceptar.value,
      canRechazar: canRechazar.value,
      canRecibir: canRecibir.value,
    }),
  )
  const descripcion = computed(() =>
    esAdmin.value
      ? 'Supervisa todas las facturas y el ciclo completo de entrega.'
      : 'Consulta el estado de tus facturas y gestiona la entrega.',
  )

  const rows = ref([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const q = ref('')
  const estadoFilter = ref('')
  const tipoFilter = ref('')
  const loading = ref(false)
  const alert = ref(null)

  // Si la respuesta ya trae el creador, ocultamos ventas ajenas al bodeguero,
  // pero siempre mostramos los traslados dirigidos a su bodega (o filtrados por el token).
  const filasVisibles = computed(() => {
    const filas = rows.value ?? []
    if (!esBodeguero.value || !idUsuario.value) return filas
    if (!filas.some((fila) => creadorDe(fila) !== null)) return filas
    const miBodegaId = auth.user?.bodega_id ?? auth.user?.bodega?.id
    return filas.filter((fila) => {
      if (creadorDe(fila) === idUsuario.value) return true
      if (!esTrasladoFactura(fila)) return false
      if (!miBodegaId) return true
      const destinoId = fila?.bodega_destino_id ?? fila?.bodega_destino?.id
      return destinoId == null || String(destinoId) === String(miBodegaId)
    })
  })

  const detailOpen = ref(false)
  const detalle = ref(null)
  const detailLoading = ref(false)
  const esCreadorDetalle = computed(() =>
    Boolean(detalle.value && idUsuario.value && creadorDe(detalle.value) === idUsuario.value),
  )

  const formOpen = ref(false)
  const editingId = ref(null)
  const formModel = ref({})
  const formErrors = ref({})
  const saving = ref(false)
  const catalogos = ref({ clientes: [], bodegas: [], bodegasDestino: null, tipos: [] })

  // Búsqueda de clientes con GET /clientes/buscar?q= (mínimo 5 caracteres).
  const clienteQuery = ref('')
  const buscandoClientes = ref(false)
  let clienteTimer

  const firmaFactura = ref(null)
  const firmaOpen = ref(false)
  const firma = ref('')
  const firmaError = ref('')
  const firmaSaving = ref(false)

  const rechazoFactura = ref(null)
  const rechazoOpen = ref(false)
  const motivo = ref('')
  const rechazoError = ref('')
  const rechazoSaving = ref(false)

  const confirmOpen = ref(false)
  const deleting = ref(null)
  const removing = ref(false)
  const confirmCreateOpen = ref(false)
  const pendingPayload = ref(null)

  let searchTimer

  watch([q, estadoFilter, tipoFilter, empresaId], () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      if (page.value !== 1) page.value = 1
      else load()
    }, 300)
  })

  // El buscador de clientes no dispara por cada tecla: 300 ms y mínimo 3 caracteres.
  watch(clienteQuery, () => {
    clearTimeout(clienteTimer)
    clienteTimer = setTimeout(() => {
      const texto = clienteQuery.value.trim()
      if (texto.length >= 3) buscarClientes(texto)
      else catalogos.value.clientes = []
    }, 300)
  })

  async function buscarClientes(texto) {
    buscandoClientes.value = true
    try {
      const result = await facturasApi.buscarClientes(texto)
      catalogos.value.clientes = result.data ?? []
    } catch {
      catalogos.value.clientes = []
    } finally {
      buscandoClientes.value = false
    }
  }

  watch(page, () => load())

  async function load() {
    loading.value = true
    try {
      const params = { q: q.value, page: page.value, limit: limit.value }
      if (estadoFilter.value) params.estado = estadoFilter.value
      if (tipoFilter.value) params.tipo_factura = tipoFilter.value
      Object.assign(params, empresaParams(esAdmin.value, empresaId.value))
      const result = await facturasApi.list(params)
      rows.value = result.data ?? []
      total.value = result.total ?? 0
    } catch (error) {
      failure(error)
    } finally {
      loading.value = false
    }
  }

  function patchRow(id, patch) {
    rows.value = rows.value.map((row) => (row.id === id ? { ...row, ...patch } : row))
    if (detalle.value?.id === id) {
      detalle.value = { ...detalle.value, ...patch }
    }
  }

  function success(message) {
    alert.value = { type: 'success', message }
  }

  function failure(error, fallback = 'No se pudo completar la acción.') {
    alert.value = { type: 'error', message: getErrorMessage(error) || fallback }
  }

  async function simpleAction(fn, id, patch, message) {
    try {
      await fn(id)
      patchRow(id, patch)
      notificarCambioPlataforma()
      success(message)
    } catch (error) {
      failure(error)
    }
  }

  function esTrasladoFactura(row) {
    return row?.tipo_factura === 'traslado' || Boolean(row?.bodega_destino_id || row?.bodega_destino?.nombre)
  }

  function recibir(row) {
    if (esTrasladoFactura(row)) {
      firmaFactura.value = row
      firma.value = ''
      firmaError.value = ''
      firmaOpen.value = true
      return
    }
    return simpleAction(
      facturasApi.recibir,
      row.id,
      { estado: 'completada' },
      'Factura completada correctamente.',
    )
  }

  function closeDetail() {
    detailOpen.value = false
  }

  async function openDetail(row) {
    detailLoading.value = true
    detailOpen.value = true
    detalle.value = null
    try {
      detalle.value = await facturasApi.get(row.id)
    } catch (error) {
      failure(error, 'No se pudo cargar el detalle.')
      closeDetail()
    } finally {
      detailLoading.value = false
    }
  }

  async function openAceptar(row) {
    if (esTrasladoFactura(row)) {
      firmaFactura.value = row
      firma.value = ''
      firmaError.value = ''
      firmaOpen.value = true
      return
    }
    firmaSaving.value = true
    try {
      await facturasApi.aceptar(row.id)
      patchRow(row.id, { estado: 'completada' })
      notificarCambioPlataforma()
      success('Factura aceptada y completada.')
    } catch (error) {
      failure(error, 'No se pudo aceptar la factura.')
    } finally {
      firmaSaving.value = false
    }
  }

  function closeFirma() {
    firmaOpen.value = false
  }

  async function confirmarAceptar() {
    if (!firmaFactura.value) return
    firmaError.value = validateFirma(firma.value)
    if (firmaError.value) return

    firmaSaving.value = true
    try {
      await facturasApi.recibir(firmaFactura.value.id, firma.value)
      patchRow(firmaFactura.value.id, {
        estado: 'completada',
        ...(detalle.value?.id === firmaFactura.value.id
          ? {
              trazabilidad: {
                ...(detalle.value?.trazabilidad ?? {}),
                firma: firma.value,
              },
            }
          : {}),
      })
      notificarCambioPlataforma()
      closeFirma()
      success('Traslado firmado y completado correctamente.')
    } catch (error) {
      firmaError.value = getErrorMessage(error) || 'No se pudo completar el traslado.'
    } finally {
      firmaSaving.value = false
    }
  }

  function closeRechazo() {
    rechazoOpen.value = false
  }

  function openRechazar(row) {
    rechazoFactura.value = row
    motivo.value = ''
    rechazoError.value = ''
    rechazoOpen.value = true
  }

  /** Contrato: `motivo_rechazo` es obligatorio, de 10 a 255 caracteres. */
  function validarMotivo() {
    const largo = motivo.value.trim().length
    if (!largo) return 'Escribe el motivo del rechazo.'
    if (largo < 10) return 'El motivo debe tener al menos 10 caracteres.'
    if (largo > 255) return 'El motivo no puede pasar de 255 caracteres.'
    return ''
  }

  async function confirmarRechazo() {
    rechazoError.value = validarMotivo()
    if (rechazoError.value) return

    rechazoSaving.value = true
    try {
      const motivoLimpio = motivo.value.trim()
      await facturasApi.rechazar(rechazoFactura.value.id, motivoLimpio)
      patchRow(rechazoFactura.value.id, {
        estado: 'rechazada',
        ...(detalle.value?.id === rechazoFactura.value.id
          ? {
              trazabilidad: {
                ...(detalle.value?.trazabilidad ?? {}),
                motivo_rechazo: motivoLimpio,
              },
            }
          : {}),
      })
      notificarCambioPlataforma()
      closeRechazo()
      success('Factura rechazada. El motivo quedó registrado.')
    } catch (error) {
      // Si el backend devuelve un 422 por campo, el aviso queda junto al motivo.
      rechazoError.value = getFieldErrors(error)?.motivo_rechazo || ''
      failure(error, 'No se pudo rechazar la factura.')
    } finally {
      rechazoSaving.value = false
    }
  }

  const pdfOpen = ref(false)
  const pdfFactura = ref(null)
  const pdfUrl = ref('')
  const pdfLoading = ref(false)
  const pdfError = ref('')

  async function abrirPdf(row) {
    pdfFactura.value = row
    pdfUrl.value = ''
    pdfError.value = ''
    pdfOpen.value = true
    if (typeof facturasApi.obtenerPdfUrl !== 'function') return
    pdfLoading.value = true
    try {
      const res = await facturasApi.obtenerPdfUrl(row.id, row.numero)
      pdfUrl.value = res?.url ?? ''
    } catch (error) {
      pdfError.value = error?.message || 'No se pudo cargar la vista previa del PDF.'
    } finally {
      pdfLoading.value = false
    }
  }

  function cerrarPdf() {
    if (pdfUrl.value && typeof URL !== 'undefined' && URL.revokeObjectURL) {
      URL.revokeObjectURL(pdfUrl.value)
    }
    pdfOpen.value = false
    pdfFactura.value = null
    pdfUrl.value = ''
    pdfError.value = ''
  }

  async function descargar(row) {
    try {
      const filename = await facturasApi.descargarPdf(row.id, row.numero)
      success(esPlataformaNativa() ? `Abriendo ${filename}.` : `Descargando ${filename}.`)
    } catch (error) {
      failure(error, 'No se pudo descargar el PDF.')
    }
  }

  function extraerListaBodegas(res) {
    if (Array.isArray(res)) return res
    if (!res || typeof res !== 'object') return null
    const directa = res.data ?? res.bodegas ?? res.bodegas_destino ?? res.items ?? res.results
    if (Array.isArray(directa)) return directa
    const primerArray = Object.values(res).find((v) => Array.isArray(v))
    return primerArray ?? null
  }

  async function cargarBodegasDestino(bodegaId) {
    if (!bodegaId || typeof facturasApi.listBodegasDestino !== 'function') {
      catalogos.value.bodegasDestino = null
      return
    }
    try {
      const res = await facturasApi.listBodegasDestino(bodegaId)
      const lista = extraerListaBodegas(res)
      catalogos.value.bodegasDestino = Array.isArray(lista) && lista.length > 0 ? lista : null
    } catch {
      catalogos.value.bodegasDestino = null
    }
  }

  async function listarTodasPaginas(listFn, params = {}) {
    const primera = await listFn({ ...params, page: 1, limit: 100 })
    const items = [...(primera?.data ?? [])]
    const totalItems = Number(primera?.total ?? items.length)
    const paginas = Math.min(50, Math.ceil(totalItems / 100))
    if (paginas > 1) {
      const resto = await Promise.all(
        Array.from({ length: paginas - 1 }, (_, i) =>
          listFn({ ...params, page: i + 2, limit: 100 })
            .then((r) => r?.data ?? [])
            .catch(() => []),
        ),
      )
      for (const lote of resto) items.push(...lote)
    }
    return items
  }

  async function loadCatalogos() {
    // Los clientes ya no se cargan completos: se buscan con /clientes/buscar.
    const [bodegasRes, tiposRes] = await Promise.allSettled([
      listarTodasPaginas(bodegasApi.list, { estado: true }),
      listarTodasPaginas(tiposApi.list, { estado: true }),
    ])
    if (bodegasRes.status === 'rejected' && tiposRes.status === 'rejected') {
      throw bodegasRes.reason
    }
    let bodegasList = bodegasRes.status === 'fulfilled' ? bodegasRes.value ?? [] : []
    if (!bodegasList.length && esBodeguero.value) {
      if (auth.user?.bodega?.id) {
        bodegasList = [auth.user.bodega]
      } else if (auth.user?.bodega_id) {
        bodegasList = [
          {
            id: auth.user.bodega_id,
            nombre: auth.user.bodega_nombre || `Bodega #${auth.user.bodega_id}`,
          },
        ]
      }
    }
    const tiposList = tiposRes.status === 'fulfilled' ? tiposRes.value ?? [] : []
    catalogos.value = {
      ...catalogos.value,
      bodegas: bodegasList,
      tipos: tiposList,
    }
    const origenActual = formModel.value.bodega_id || (bodegasList.length === 1 ? bodegasList[0].id : '')
    if (formModel.value.tipo_factura === 'traslado' && origenActual) {
      await cargarBodegasDestino(origenActual)
    }
  }

  function closeForm() {
    formOpen.value = false
  }

  function openCreate(tipo = 'venta') {
    editingId.value = null
    formModel.value = {
      tipo_factura: tipo === 'traslado' ? 'traslado' : 'venta',
      ...(esBodeguero.value && auth.user?.bodega_id ? { bodega_id: auth.user.bodega_id } : {}),
    }
    formErrors.value = {}
    clienteQuery.value = ''
    catalogos.value.clientes = []
    catalogos.value.bodegasDestino = null
    formOpen.value = true
    loadCatalogos().catch((error) => failure(error, 'No se pudieron cargar los catálogos.'))
  }

  async function openEdit(row) {
    editingId.value = row.id
    formErrors.value = {}
    clienteQuery.value = ''
    formOpen.value = true
    try {
      const [factura] = await Promise.all([facturasApi.get(row.id), loadCatalogos()])
      formModel.value = aFormModel(factura)
      // El cliente actual queda visible en el selector; buscar lo reemplaza.
      catalogos.value.clientes = [
        {
          id: factura.cliente_id,
          nombre: factura.cliente_nombre || `Cliente #${factura.cliente_id}`,
        },
      ]
    } catch (error) {
      failure(error, 'No se pudo cargar la factura.')
    }
  }

  async function save(payload) {
    if (!editingId.value) {
      pendingPayload.value = payload
      confirmCreateOpen.value = true
      return
    }
    saving.value = true
    try {
      const id = editingId.value
      const payloadFinal = await registrarProductosNuevos(payload)
      const updated = await facturasApi.update(id, payloadFinal)
      patchRow(id, { ...payloadFinal, ...updated })
      success('Factura actualizada. Los cambios ya están guardados.')
      formErrors.value = {}
      notificarCambioPlataforma()
      closeForm()
    } catch (error) {
      formErrors.value = getFieldErrors(error)
      failure(error, 'No se pudo guardar la factura.')
    } finally {
      saving.value = false
    }
  }

  function closeConfirmCreate() {
    confirmCreateOpen.value = false
    pendingPayload.value = null
  }

  async function refrescarTiposCatalogo() {
    try {
      catalogos.value.tipos = await listarTodasPaginas(tiposApi.list, { estado: true })
    } catch {
      // Si falla la recarga de tipos, se conserva el catálogo actual.
    }
  }

  async function registrarProductosNuevos(payload) {
    const bodegaId = Number(payload?.bodega_id)
    if (!bodegaId || !Array.isArray(payload?.detalle)) return payload

    const norm = (s) =>
      String(s ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase()

    const buscarEnCatalogo = (clave) => {
      const encontrado = (catalogos.value.tipos ?? []).find(
        (t) => (t?.bodega_id == null || Number(t.bodega_id) === bodegaId) && norm(t.nombre) === clave,
      )
      return encontrado?.id ? Number(encontrado.id) : null
    }

    const puedeCrearTipo =
      tienePermiso(auth.permisos, auth.role, 'tipos', 'create') && typeof tiposApi.create === 'function'

    const detalleFinal = []
    let requiereFallbackBackend = false

    for (const linea of payload.detalle) {
      if (linea.tipo_id) {
        detalleFinal.push(linea)
        continue
      }
      const nombreNuevo = String(linea.producto_nombre || linea.descripcion || '').trim()
      if (!nombreNuevo) {
        detalleFinal.push(linea)
        continue
      }
      const clave = norm(nombreNuevo)
      let tipoId = buscarEnCatalogo(clave)

      if (!tipoId && puedeCrearTipo) {
        try {
          const creado = await tiposApi.create({ nombre: nombreNuevo, bodega_id: bodegaId })
          if (creado?.id) {
            tipoId = Number(creado.id)
            catalogos.value.tipos = [...(catalogos.value.tipos ?? []), creado]
          }
        } catch (error) {
          // Si ya existe en esa bodega (400), recargamos el catálogo y reutilizamos su id.
          if (error?.response?.status === 400) {
            await refrescarTiposCatalogo()
            tipoId = buscarEnCatalogo(clave)
          }
        }
      }

      if (tipoId) {
        const { producto_nombre: _omit, ...resto } = linea
        detalleFinal.push({ ...resto, tipo_id: tipoId })
      } else {
        requiereFallbackBackend = true
        detalleFinal.push(linea)
      }
    }

    return requiereFallbackBackend
      ? { ...payload, guardar_en_catalogo: true, detalle: detalleFinal }
      : { ...payload, detalle: detalleFinal }
  }

  async function confirmarCreacion() {
    if (!pendingPayload.value) return
    saving.value = true
    try {
      const payloadFinal = await registrarProductosNuevos(pendingPayload.value)
      const created = await facturasApi.create(payloadFinal)
      const creada = esBodeguero.value && idUsuario.value
        ? { ...created, creado_por_id: created.creado_por_id ?? idUsuario.value }
        : created
      rows.value = [creada, ...rows.value]
      total.value += 1
      success(mensajeCreacion(created))
      formErrors.value = {}
      notificarCambioPlataforma()
      closeConfirmCreate()
      closeForm()
    } catch (error) {
      formErrors.value = getFieldErrors(error)
      closeConfirmCreate()
      failure(error, 'No se pudo guardar la factura.')
    } finally {
      saving.value = false
    }
  }

  function askDelete(row) {
    deleting.value = row
    confirmOpen.value = true
  }

  function closeConfirm() {
    confirmOpen.value = false
  }

  async function confirmDelete() {
    removing.value = true
    try {
      await facturasApi.remove(deleting.value.id)
      rows.value = rows.value.filter((row) => row.id !== deleting.value.id)
      total.value = Math.max(0, total.value - 1)
      closeConfirm()
      notificarCambioPlataforma()
      success('Factura eliminada. Ya no aparece en la lista.')
    } catch (error) {
      failure(error, 'No se pudo eliminar la factura.')
    } finally {
      removing.value = false
    }
  }

  onMounted(() => {
    load()
    const idQuery = new URLSearchParams(window.location.search).get('id')
    if (idQuery) openDetail({ id: Number(idQuery) })
  })

  return {
    canCreate,
    canEdit,
    canDelete,
    canRecibir,
    canAceptar,
    canRechazar,
    canPdf,
    descripcion,
    estadoOptions,
    columns,
    esAdmin,
    esCliente,
    empresaId,
    empresaOpciones,
    rows,
    filasVisibles,
    total,
    page,
    limit,
    q,
    estadoFilter,
    tipoFilter,
    loading,
    alert,
    recibir,
    detailOpen,
    detalle,
    detailLoading,
    esCreadorDetalle,
    openDetail,
    closeDetail,
    firmaFactura,
    firmaOpen,
    firma,
    firmaError,
    firmaSaving,
    openAceptar,
    confirmarAceptar,
    closeFirma,
    rechazoFactura,
    rechazoOpen,
    motivo,
    rechazoError,
    rechazoSaving,
    openRechazar,
    confirmarRechazo,
    closeRechazo,
    descargar,
    pdfOpen,
    pdfFactura,
    pdfUrl,
    pdfLoading,
    pdfError,
    abrirPdf,
    cerrarPdf,
    catalogos,
    cargarBodegasDestino,
    clienteQuery,
    buscandoClientes,
    formOpen,
    editingId,
    formModel,
    formErrors,
    saving,
    openCreate,
    openEdit,
    save,
    closeForm,
    confirmOpen,
    deleting,
    removing,
    askDelete,
    confirmDelete,
    closeConfirm,
    confirmCreateOpen,
    confirmarCreacion,
    closeConfirmCreate,
  }
}
