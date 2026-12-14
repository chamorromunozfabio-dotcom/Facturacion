import { computed, ref, watch } from 'vue'
import { getErrorMessage } from '../../../shared/api/clienteHttp'
import { notificarCambioPlataforma } from '../../../shared/utils/eventosPlataforma'
import { coincideBusqueda } from '../../../shared/utils/normalizarBusqueda'
import bodegasApi from '../../catalogos/api/bodegasApi'
import tiposApi from '../../catalogos/api/tiposApi'
import usuariosApi from '../../catalogos/api/usuariosApi'
import { BODEGA_FIELDS } from '../../catalogos/utils/camposBodegas'
import { quitarVacios } from '../../catalogos/utils/helpersCrud'

const BODEGUERO_FIELDS = [
  { key: 'nombre', label: 'Nombre', required: true, maxLength: 100 },
  {
    key: 'correo',
    label: 'Correo',
    type: 'email',
    required: true,
    noSpaces: true,
    hint: 'Ej. bodeguero@empresa.com.',
  },
  {
    key: 'contrasena',
    label: 'Contraseña',
    type: 'password',
    required: true,
    minLength: 8,
    hint: 'Mínimo 8 caracteres.',
  },
  {
    key: 'numero_documento',
    label: 'Número de documento',
    digitsOnly: true,
    maxLength: 20,
    hint: 'Solo números; se usará al asignarlo a una bodega.',
  },
  {
    key: 'telefono',
    label: 'Teléfono',
    digitsOnly: true,
    maxLength: 15,
    pattern: /^[0-9]{7,15}$/,
    message: 'Solo dígitos: entre 7 y 15.',
    hint: 'Solo números, entre 7 y 15.',
  },
]

/**
 * Carga y CRUD sin paginación de Bodegas, Bodegueros y Productos de una empresa.
 * Mantiene contadores sincronizados, filtros rápidos en cliente y modales únicos.
 */
const SECCIONES_VALIDAS = ['bodegas', 'bodegueros', 'productos']

function leerSeccionInicial() {
  if (typeof window === 'undefined') return 'bodegas'
  const sec = new URLSearchParams(window.location.search).get('seccion')
  return SECCIONES_VALIDAS.includes(sec) ? sec : 'bodegas'
}

function estaActivo(item) {
  return (
    item?.estado !== false &&
    item?.estado !== 'inactivo' &&
    item?.estado !== 'inactiva' &&
    item?.estado !== 0
  )
}

export function useEmpresaGestion(empresaRef, options = {}) {
  const esMiEmpresa = Boolean(options.esMiEmpresa)
  const tab = ref(leerSeccionInicial())
  const q = ref('')
  const loading = ref(false)
  const alert = ref(null)

  watch(tab, (nuevaSeccion, anterior) => {
    if (anterior && nuevaSeccion !== anterior) {
      const teniaBusqueda = Boolean(q.value.trim())
      q.value = ''
      if (nuevaSeccion === 'productos' && (teniaBusqueda || productosPage.value !== 1)) {
        productosPage.value = 1
        cargarProductos()
      }
    }
    if (typeof window === 'undefined' || !window.history?.replaceState) return
    const url = new URL(window.location.href)
    if (!esMiEmpresa && !url.searchParams.get('empresa')) return
    url.searchParams.set('seccion', nuevaSeccion)
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
  })

  const bodegas = ref([])
  const bodegueros = ref([])
  const productos = ref([])
  const productosPage = ref(1)
  const productosLimit = 12
  const productosTotal = ref(0)
  const productosLoading = ref(false)
  let searchProductosTimer

  const modalOpen = ref(false)
  const editing = ref(null)
  const form = ref({})
  const saving = ref(false)

  const empresaId = computed(() => empresaRef.value?.id ?? null)

  function nombreBodegaPorId(id) {
    return bodegas.value.find((b) => String(b.id) === String(id))?.nombre ?? ''
  }

  function bodegasAsignadasDe(bodegueroId) {
    return bodegas.value
      .filter((b) => String(b.bodeguero_id ?? b.bodeguero?.id ?? '') === String(bodegueroId))
      .map((b) => b.nombre)
  }

  async function cargarTodoRecurso(apiResource, baseParams) {
    const primera = await apiResource.list({ page: 1, limit: 100, ...baseParams })
    const items = [...(primera?.data ?? [])]
    const total = Number(primera?.total ?? items.length)
    const paginas = Math.min(20, Math.ceil(total / 100))
    if (paginas > 1) {
      const resto = await Promise.all(
        Array.from({ length: paginas - 1 }, (_, i) =>
          apiResource
            .list({ page: i + 2, limit: 100, ...baseParams })
            .then((r) => r?.data ?? [])
            .catch(() => []),
        ),
      )
      for (const lote of resto) items.push(...lote)
    }
    return items
  }

  function mapearProducto(p) {
    return {
      ...p,
      bodega_nombre: p.bodega_nombre || p.bodega?.nombre || nombreBodegaPorId(p.bodega_id) || 'General',
    }
  }

  function filtroEmpresaActual() {
    const id = Number(empresaId.value) || empresaId.value
    return esMiEmpresa || !id ? {} : { empresa_id: id }
  }

  async function cargarProductos() {
    if (!empresaId.value && !esMiEmpresa) return
    productosLoading.value = true
    try {
      const qTexto = tab.value === 'productos' ? q.value.trim() : ''
      const res = await tiposApi.list({
        page: productosPage.value,
        limit: productosLimit,
        ...(qTexto ? { q: qTexto } : {}),
        ...filtroEmpresaActual(),
      })
      const lista = res?.data ?? []
      productos.value = lista.map(mapearProducto)
      productosTotal.value = Number(res?.total ?? lista.length)
    } catch (error) {
      productos.value = []
      productosTotal.value = 0
      alert.value = { type: 'error', message: getErrorMessage(error) }
    } finally {
      productosLoading.value = false
    }
  }

  async function cargarTodo() {
    if (!empresaId.value && !esMiEmpresa) return
    loading.value = true
    alert.value = null
    try {
      const filtroEmpresa = filtroEmpresaActual()
      const qProd = tab.value === 'productos' ? q.value.trim() : ''
      const [resBod, resUsr, resProd] = await Promise.allSettled([
        cargarTodoRecurso(bodegasApi, filtroEmpresa),
        cargarTodoRecurso(usuariosApi, { rol: 'bodeguero', ...filtroEmpresa }),
        tiposApi.list({
          page: productosPage.value,
          limit: productosLimit,
          ...(qProd ? { q: qProd } : {}),
          ...filtroEmpresa,
        }),
      ])

      const errores = []
      if (resBod.status === 'fulfilled') {
        bodegas.value = resBod.value.map((b) => ({
          ...b,
          bodeguero_nombre: b.bodeguero_nombre || b.recibe_nombre || 'Sin asignar',
        }))
      } else {
        bodegas.value = []
        errores.push(getErrorMessage(resBod.reason))
      }

      if (resUsr.status === 'fulfilled') {
        bodegueros.value = resUsr.value
      } else {
        bodegueros.value = []
        errores.push(getErrorMessage(resUsr.reason))
      }

      if (resProd.status === 'fulfilled') {
        const listaProd = resProd.value?.data ?? []
        productos.value = listaProd.map(mapearProducto)
        productosTotal.value = Number(resProd.value?.total ?? listaProd.length)
      } else {
        productos.value = []
        productosTotal.value = 0
        errores.push(getErrorMessage(resProd.reason))
      }

      if (errores.length) {
        alert.value = { type: 'error', message: errores[0] }
      }
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) || 'No se pudieron cargar los datos de la empresa.' }
    } finally {
      loading.value = false
    }
  }

  watch(
    empresaId,
    (id, oldId) => {
      q.value = ''
      productosPage.value = 1
      if (oldId && id !== oldId) tab.value = 'bodegas'
      if (id || esMiEmpresa) cargarTodo()
    },
    { immediate: true },
  )

  watch(productosPage, () => {
    cargarProductos()
  })

  watch(q, () => {
    if (tab.value !== 'productos') return
    clearTimeout(searchProductosTimer)
    searchProductosTimer = setTimeout(() => {
      if (productosPage.value !== 1) productosPage.value = 1
      else cargarProductos()
    }, 300)
  })

  const bodegasVisibles = computed(() =>
    bodegas.value.filter((b) =>
      coincideBusqueda([b.nombre, b.codigo, b.ciudad, b.bodeguero_nombre, b.telefono], q.value),
    ),
  )

  const bodeguerosVisibles = computed(() =>
    bodegueros.value
      .map((u) => ({
        ...u,
        bodegas_nombres: bodegasAsignadasDe(u.id).join(', ') || 'Sin asignar',
      }))
      .filter((u) =>
        coincideBusqueda([u.nombre, u.correo, u.numero_documento, u.telefono, u.bodegas_nombres], q.value),
      ),
  )

  const productosVisibles = computed(() => {
    if (productos.value.length > productosLimit) {
      const inicio = (productosPage.value - 1) * productosLimit
      return productos.value.slice(inicio, inicio + productosLimit)
    }
    return productos.value
  })

  const bodegueroOptions = computed(() =>
    bodegueros.value
      .filter((u) => u.estado !== false)
      .map((u) => ({ value: String(u.id), label: u.nombre })),
  )

  const bodegaOptions = computed(() =>
    bodegas.value
      .filter((b) => b.estado !== false)
      .map((b) => ({ value: String(b.id), label: b.nombre })),
  )

  const fields = computed(() => {
    if (tab.value === 'bodegas') {
      const idxRecibe = BODEGA_FIELDS.findIndex((f) => f.key === 'recibe_nombre')
      const generales = BODEGA_FIELDS.slice(0, idxRecibe)
      const opciones = [...bodegueroOptions.value]
      const asignadoId = editing.value?.bodeguero_id ?? editing.value?.bodeguero?.id
      if (asignadoId != null && asignadoId !== '' && !opciones.some((o) => o.value === String(asignadoId))) {
        opciones.unshift({
          value: String(asignadoId),
          label: editing.value?.bodeguero_nombre || `Bodeguero #${asignadoId}`,
        })
      }
      return [
        ...generales,
        {
          key: 'bodeguero_id',
          label: 'Bodeguero encargado',
          type: 'select',
          options: [{ value: '', label: 'Sin asignar' }, ...opciones],
          hint: 'Será el responsable de recibir en esta bodega.',
        },
      ]
    }
    if (tab.value === 'bodegueros') {
      return BODEGUERO_FIELDS.map((f) =>
        editing.value && f.key === 'contrasena'
          ? { ...f, required: false, label: 'Contraseña (vacía = no cambiar)' }
          : f,
      )
    }
    return [
      { key: 'nombre', label: 'Nombre', required: true, maxLength: 100 },
      {
        key: 'bodega_id',
        label: 'Bodega',
        type: 'select',
        required: true,
        options: [{ value: '', label: 'Selecciona la bodega…' }, ...bodegaOptions.value],
      },
    ]
  })

  const modalTitulos = computed(() => {
    const map = {
      bodegas: { crear: 'Nueva bodega', editar: 'Editar bodega', submit: 'Crear bodega' },
      bodegueros: { crear: 'Nuevo bodeguero', editar: 'Editar bodeguero', submit: 'Crear bodeguero' },
      productos: { crear: 'Nuevo producto', editar: 'Editar producto', submit: 'Crear producto' },
    }
    return map[tab.value]
  })

  function openCreate() {
    editing.value = null
    form.value = Object.fromEntries(fields.value.map((f) => [f.key, '']))
    modalOpen.value = true
  }

  function openEdit(row) {
    editing.value = row
    if (tab.value === 'bodegas') {
      form.value = Object.fromEntries(
        fields.value.map((f) => [
          f.key,
          f.key === 'bodeguero_id'
            ? String(row.bodeguero_id ?? row.bodeguero?.id ?? '')
            : row[f.key] ?? '',
        ]),
      )
    } else if (tab.value === 'bodegueros') {
      form.value = {
        nombre: row.nombre ?? '',
        correo: row.correo ?? '',
        contrasena: '',
        numero_documento: row.numero_documento ?? '',
        telefono: row.telefono ?? '',
      }
    } else {
      form.value = {
        nombre: row.nombre ?? '',
        bodega_id: row.bodega_id == null ? '' : String(row.bodega_id),
      }
    }
    modalOpen.value = true
  }

  function construirPayload(raw) {
    if (tab.value === 'bodegas') {
      const limpio = Object.fromEntries(Object.entries(raw).filter(([k]) => k !== 'bodeguero_id'))
      if (typeof limpio.codigo === 'string') limpio.codigo = limpio.codigo.trim().toUpperCase()
      if (!esMiEmpresa && empresaId.value) limpio.empresa_id = Number(empresaId.value)
      if (raw.bodeguero_id) {
        limpio.bodeguero_id = Number(raw.bodeguero_id)
        const bod = bodegueros.value.find((u) => String(u.id) === String(raw.bodeguero_id))
        if (bod) {
          limpio.recibe_nombre = bod.nombre
          limpio.recibe_documento = bod.numero_documento || limpio.telefono || '0000000'
          limpio.recibe_cargo = bod.cargo || 'Bodeguero'
          limpio.recibe_telefono = bod.telefono || limpio.telefono
        }
      } else {
        if (editing.value?.bodeguero_id != null) limpio.bodeguero_id = null
        limpio.recibe_nombre = editing.value?.recibe_nombre || limpio.nombre || 'Por asignar'
        limpio.recibe_documento = editing.value?.recibe_documento || limpio.telefono || '0000000'
        limpio.recibe_cargo = editing.value?.recibe_cargo || 'Por asignar'
        limpio.recibe_telefono = editing.value?.recibe_telefono || limpio.telefono
      }
      return limpio
    }
    if (tab.value === 'bodegueros') {
      const clean = quitarVacios(raw)
      if (!esMiEmpresa && empresaId.value) {
        clean.rol_id = 2
        clean.empresa_id = Number(empresaId.value)
      }
      return clean
    }
    return {
      nombre: String(raw.nombre ?? '').trim(),
      bodega_id: raw.bodega_id ? Number(raw.bodega_id) : null,
    }
  }

  function apiActual() {
    if (tab.value === 'bodegas') return bodegasApi
    if (tab.value === 'bodegueros') return usuariosApi
    return tiposApi
  }

  async function save(payload) {
    saving.value = true
    try {
      const api = apiActual()
      const clean = construirPayload(payload)
      if (editing.value) {
        await api.update(editing.value.id, clean)
        alert.value = { type: 'success', message: 'Registro actualizado correctamente.' }
      } else {
        await api.create(clean)
        alert.value = { type: 'success', message: 'Registro creado correctamente.' }
      }
      modalOpen.value = false
      notificarCambioPlataforma()
      await cargarTodo()
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) || 'No se pudo guardar el registro.' }
    } finally {
      saving.value = false
    }
  }

  async function toggleEstado(item) {
    const api = apiActual()
    const nuevoEstado = !estaActivo(item)
    try {
      if (typeof api.cambiarEstado === 'function') {
        await api.cambiarEstado(item.id, nuevoEstado)
      } else {
        await api.update(item.id, { estado: nuevoEstado })
      }
      alert.value = {
        type: 'success',
        message: nuevoEstado ? 'Registro activado.' : 'Registro desactivado.',
      }
      notificarCambioPlataforma()
      await cargarTodo()
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) || 'No se pudo cambiar el estado.' }
    }
  }

  return {
    tab,
    q,
    loading,
    alert,
    bodegas,
    bodegueros,
    productos,
    productosPage,
    productosLimit,
    productosTotal,
    productosLoading,
    bodegasVisibles,
    bodeguerosVisibles,
    productosVisibles,
    modalOpen,
    editing,
    form,
    saving,
    fields,
    modalTitulos,
    openCreate,
    openEdit,
    save,
    toggleEstado,
    estaActivo,
  }
}
