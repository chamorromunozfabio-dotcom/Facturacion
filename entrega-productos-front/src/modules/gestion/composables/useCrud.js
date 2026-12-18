import { computed, onMounted, ref, unref, watch } from 'vue'
import { getErrorMessage } from '../../../shared/api/clienteHttp'
import { notificarCambioPlataforma } from '../../../shared/utils/eventosPlataforma'
import { tienePermiso } from '../../../shared/config/reglasPermisos'
import { useAuthStore } from '../../autenticacion/store/autenticacionStore'
import { changedFields, errorMessage, paramsLista } from '../utils/helpersCrud'

/** Resuelve arrays, refs, computeds y funciones con la misma interfaz. */
function resolver(valor, ...args) {
  return typeof valor === 'function' ? valor(...args) : unref(valor)
}

function esPromesa(valor) {
  return Boolean(valor && typeof valor.then === 'function')
}

/**
 * Esqueleto común de los listados con alta, edición y baja.
 * Cada vista aporta su configuración: columnas, campos, mensajes y reglas propias.
 */
export function useCrud(config) {
  const {
    modulo,
    api,
    columns,
    fields,
    createLabel,
    emptyForm,
    formFromRow,
    cleanPayload = (payload) => payload,
    normalizarCambio,
    actualParaCambios,
    duplicateMessage,
    mensajes = {},
    confirmacion: confirmacionConfig = {},
    paramsExtra = () => ({}),
    filtros = [],
    transformarFila = (fila) => fila,
    filtrarFila,
    alMontar,
    antesDeAbrir,
    despuesDeGuardar,
  } = config

  const auth = useAuthStore()
  const canCreate = computed(() => tienePermiso(auth.permisos, auth.role, modulo, 'create'))
  const canEdit = computed(() => tienePermiso(auth.permisos, auth.role, modulo, 'edit'))
  const canDelete = computed(() => tienePermiso(auth.permisos, auth.role, modulo, 'delete'))

  const columnas = computed(() => resolver(columns))
  const campos = computed(() => resolver(fields))
  const confirmacion = computed(() => resolver(confirmacionConfig))

  const rows = ref([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const q = ref('')
  const loading = ref(false)
  const alert = ref(null)

  const modalOpen = ref(false)
  const editing = ref(null)
  const form = ref({})
  const saving = ref(false)

  const confirmOpen = ref(false)
  const deleting = ref(null)
  const removing = ref(false)

  let searchTimer

  watch([q, ...filtros], () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      if (page.value !== 1) page.value = 1
      else load()
    }, 300)
  })

  watch(page, () => load())

  async function load() {
    loading.value = true
    try {
      const extra = resolver(paramsExtra)
      const result = await api.list(
        paramsLista({
          q: q.value,
          page: page.value,
          limit: limit.value,
          extra,
        }),
      )
      const recibidos = result.data ?? []
      const totalServidor = Number(result.total ?? recibidos.length)

      if (typeof filtrarFila === 'function') {
        const filtradosPagina = recibidos.filter(filtrarFila)
        const huboDescartados = filtradosPagina.length < recibidos.length
        if (totalServidor > recibidos.length && (huboDescartados || page.value > 1)) {
          const primera = await api.list(
            paramsLista({ q: q.value, page: 1, limit: 100, extra }),
          )
          const todos = [...(primera?.data ?? [])]
          const totalReal = Number(primera?.total ?? todos.length)
          const paginas = Math.min(20, Math.ceil(totalReal / 100))
          if (paginas > 1) {
            const resto = await Promise.all(
              Array.from({ length: paginas - 1 }, (_, i) =>
                api
                  .list(paramsLista({ q: q.value, page: i + 2, limit: 100, extra }))
                  .then((r) => r?.data ?? [])
                  .catch(() => []),
              ),
            )
            for (const lote of resto) todos.push(...lote)
          }
          const todosFiltrados = todos.filter(filtrarFila)
          const inicio = (page.value - 1) * limit.value
          rows.value = todosFiltrados
            .slice(inicio, inicio + limit.value)
            .map(transformarFila)
          total.value = todosFiltrados.length
          return
        }
        rows.value = filtradosPagina.map(transformarFila)
        total.value = huboDescartados ? filtradosPagina.length : totalServidor
        return
      }

      rows.value = recibidos.map(transformarFila)
      total.value = totalServidor
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) }
    } finally {
      loading.value = false
    }
  }

  function abrir(prepare) {
    const antes = antesDeAbrir ? antesDeAbrir() : null
    const continuar = () => {
      const resultado = prepare()
      if (esPromesa(resultado)) {
        return resultado.then((formulario) => {
          form.value = formulario
          modalOpen.value = true
        })
      }
      form.value = resultado
      modalOpen.value = true
    }
    return esPromesa(antes) ? antes.then(continuar) : continuar()
  }

  function openCreate() {
    return abrir(() => {
      editing.value = null
      return resolver(emptyForm)
    })
  }

  function openEdit(row) {
    return abrir(() => {
      editing.value = row
      return resolver(formFromRow, row)
    })
  }

  async function save(payload) {
    saving.value = true
    const clean = cleanPayload(payload)
    try {
      if (editing.value) {
        const actual = actualParaCambios ? actualParaCambios(editing.value) : editing.value
        const changes = normalizarCambio
          ? changedFields(clean, actual, normalizarCambio)
          : changedFields(clean, actual)
        if (Object.keys(changes).length === 0) {
          modalOpen.value = false
          alert.value = { type: 'info', message: mensajes.sinCambios }
          return
        }
        const updated = await api.update(editing.value.id, changes)
        const merged = transformarFila({ ...editing.value, ...updated })
        rows.value = rows.value.map((row) => (row.id === merged.id ? merged : row))
        alert.value = {
          type: 'success',
          message: resolver(mensajes.actualizado, clean, merged),
        }
      } else {
        const created = transformarFila(await api.create(clean))
        rows.value = [created, ...rows.value]
        total.value += 1
        alert.value = {
          type: 'success',
          message: resolver(mensajes.creado, clean, created, payload),
        }
      }
      modalOpen.value = false
      notificarCambioPlataforma()
      if (despuesDeGuardar) despuesDeGuardar(clean)
    } catch (error) {
      alert.value = {
        type: 'error',
        message: errorMessage(error, mensajes.fallbackGuardar, duplicateMessage),
      }
    } finally {
      saving.value = false
    }
  }

  function askDelete(row) {
    deleting.value = row
    confirmOpen.value = true
  }

  async function confirmDelete() {
    removing.value = true
    try {
      await api.remove(deleting.value.id)
      rows.value = rows.value.filter((row) => row.id !== deleting.value.id)
      total.value = Math.max(0, total.value - 1)
      confirmOpen.value = false
      // Si el borrado se pidió desde el modal de edición, este también se cierra.
      modalOpen.value = false
      notificarCambioPlataforma()
      alert.value = {
        type: 'success',
        message: resolver(mensajes.eliminado, deleting.value),
      }
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) }
    } finally {
      removing.value = false
    }
  }

  async function toggleEstado(row) {
    if (!api.cambiarEstado) return
    const nuevoEstado = row.estado === false
    if (nuevoEstado && row.empresa_estado && row.empresa_estado !== 'activa') {
      alert.value = {
        type: 'error',
        message: 'No se puede activar porque la empresa está suspendida o inactiva. Reactiva primero la empresa.',
      }
      return
    }
    try {
      const updated = transformarFila(await api.cambiarEstado(row.id, nuevoEstado))
      rows.value = rows.value.map((item) =>
        item.id === row.id ? { ...item, ...updated, estado: updated?.estado ?? nuevoEstado } : item,
      )
      // Si el cambio salió del modal de edición, el registro en edición
      // refleja el nuevo estado para que el botón cambie de texto.
      if (editing.value && editing.value.id === row.id) {
        editing.value = { ...editing.value, estado: updated?.estado ?? nuevoEstado }
      }
      notificarCambioPlataforma()
      alert.value = {
        type: 'success',
        message: `${nuevoEstado ? 'Activado' : 'Desactivado'} correctamente.`,
      }
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) }
    }
  }

  onMounted(() => {
    load()
    if (alMontar) alMontar()
  })

  return {
    canCreate,
    canEdit,
    canDelete,
    columnas,
    campos,
    createLabel,
    confirmacion,
    rows,
    total,
    page,
    limit,
    q,
    loading,
    alert,
    modalOpen,
    editing,
    form,
    saving,
    confirmOpen,
    deleting,
    removing,
    load,
    openCreate,
    openEdit,
    save,
    askDelete,
    confirmDelete,
    toggleEstado,
  }
}
