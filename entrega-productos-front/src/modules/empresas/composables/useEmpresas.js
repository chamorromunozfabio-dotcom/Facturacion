import { computed, onMounted, ref, watch } from 'vue'
import empresasApi from '../api/empresasApi'
import { getErrorMessage, getFieldErrors } from '../../../shared/api/clienteHttp'
import { notificarCambioPlataforma } from '../../../shared/utils/eventosPlataforma'
import { registrar } from '../../autenticacion/api/registroApi'
import { erroresDelBackend } from '../../autenticacion/utils/validacionRegistro'

const ESTADOS = [
  { value: '', label: 'Todas' },
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'activa', label: 'Activas' },
  { value: 'rechazada', label: 'Rechazadas' },
  { value: 'suspendida', label: 'Suspendidas' },
]

/**
 * Estado del listado de empresas. La aprobación, el rechazo y la suspensión
 * cambian el estado en el backend; acá solo se refleja la respuesta.
 */
export function useEmpresas() {
  const rows = ref([])
  const total = ref(0)
  const page = ref(1)
  const limit = ref(10)
  const q = ref('')
  const estado = ref('')
  const loading = ref(false)
  const alert = ref(null)

  const rechazoOpen = ref(false)
  const rechazoEmpresa = ref(null)
  const motivoRechazo = ref('')
  const rechazoError = ref('')
  const rechazoSaving = ref(false)

  const detalleOpen = ref(false)
  const detalleEmpresa = ref(null)

  // Edición de datos de una empresa (admin, desde el detalle).
  const editOpen = ref(false)
  const editEmpresa = ref(null)
  const editForm = ref({})
  const editSaving = ref(false)

  const crearOpen = ref(false)
  const crearSaving = ref(false)
  const crearError = ref('')
  const crearFieldErrors = ref({})

  const confirmOpen = ref(false)
  const deleting = ref(null)
  const removing = ref(false)
  const passwordOpen = ref(false)
  const passwordEmpresa = ref(null)
  const passwordForm = ref({ contrasena_nueva: '', confirmar: '' })
  const passwordSaving = ref(false)

  let searchTimer

  const estadoOptions = ESTADOS

  const rechazoValido = computed(() => {
    const len = motivoRechazo.value.trim().length
    return len >= 10 && len <= 255
  })

  watch([q, estado], () => {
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
      const params = { q: q.value, page: page.value, limit: limit.value }
      if (estado.value) params.estado = estado.value
      const result = await empresasApi.list(params)
      rows.value = result.data ?? []
      total.value = result.total ?? 0
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) }
    } finally {
      loading.value = false
    }
  }

  function patchEmpresa(id, patch) {
    rows.value = rows.value.map((row) => (row.id === id ? { ...row, ...patch } : row))
  }

  async function cambiarEstado(row, nuevoEstado, mensaje, extra = {}) {
    try {
      const actualizada = await empresasApi.cambiarEstado(row.id, {
        estado: nuevoEstado,
        ...extra,
      })
      patchEmpresa(row.id, { estado: nuevoEstado, ...extra, ...actualizada })
      if (detalleEmpresa.value?.id === row.id) {
        detalleEmpresa.value = { ...detalleEmpresa.value, estado: nuevoEstado, ...extra, ...actualizada }
      }
      if (editEmpresa.value?.id === row.id) {
        editEmpresa.value = { ...editEmpresa.value, estado: nuevoEstado, ...extra, ...actualizada }
      }
      notificarCambioPlataforma()
      alert.value = { type: 'success', message: mensaje }
      return true
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) }
      return false
    }
  }

  function aprobar(row) {
    return cambiarEstado(row, 'activa', `"${row.razon_social}" fue aprobada y ya puede ingresar.`)
  }

  function suspender(row) {
    return cambiarEstado(
      row,
      'suspendida',
      `"${row.razon_social}" quedó suspendida. Sus usuarios no podrán ingresar.`,
    )
  }

  function reactivar(row) {
    return cambiarEstado(row, 'activa', `"${row.razon_social}" fue reactivada.`)
  }

  function abrirDetalle(row) {
    detalleEmpresa.value = row
    detalleOpen.value = true
  }

  function closeDetalle() {
    detalleOpen.value = false
  }

  /** El admin edita los datos de contacto: el NIT y el estado no se tocan. */
  function abrirEditar(row) {
    detalleOpen.value = false
    editEmpresa.value = row
    editForm.value = {
      razon_social: row.razon_social ?? '',
      representante: row.representante ?? '',
      correo: row.correo ?? '',
      telefono: row.telefono ?? '',
      direccion: row.direccion ?? '',
    }
    editOpen.value = true
  }

  function closeEditar() {
    editOpen.value = false
  }

  async function guardarEdicion(payload) {
    if (!editEmpresa.value) return
    editSaving.value = true
    try {
      const actualizada = await empresasApi.update(editEmpresa.value.id, payload)
      patchEmpresa(editEmpresa.value.id, { ...payload, ...actualizada })
      editOpen.value = false
      alert.value = {
        type: 'success',
        message: `"${payload.razon_social}" quedó actualizada.`,
      }
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) }
    } finally {
      editSaving.value = false
    }
  }

  function abrirCrear() {
    crearError.value = ''
    crearFieldErrors.value = {}
    crearOpen.value = true
  }

  function closeCrear() {
    crearOpen.value = false
  }

  function abrirContrasena(row) {
    detalleOpen.value = false
    passwordEmpresa.value = row
    passwordForm.value = { contrasena_nueva: '', confirmar: '' }
    passwordOpen.value = true
  }

  function closeContrasena() {
    passwordOpen.value = false
  }

  async function guardarContrasena(payload) {
    const target = passwordEmpresa.value || editEmpresa.value
    if (!target) return
    if (payload.contrasena_nueva !== payload.confirmar) {
      alert.value = { type: 'error', message: 'Las contraseñas no coinciden.' }
      return
    }
    passwordSaving.value = true
    try {
      await empresasApi.cambiarContrasena(target.id, {
        contrasena_nueva: payload.contrasena_nueva,
      })
      passwordOpen.value = false
      editOpen.value = false
      alert.value = {
        type: 'success',
        message: `Contraseña de "${target.razon_social}" actualizada.`,
      }
    } catch (error) {
      alert.value = { type: 'error', message: getErrorMessage(error) }
    } finally {
      passwordSaving.value = false
    }
  }

  function askDelete(row) {
    detalleOpen.value = false
    editOpen.value = false
    deleting.value = row
    confirmOpen.value = true
  }

  function cancelDelete() {
    confirmOpen.value = false
  }

  async function confirmDelete() {
    if (!deleting.value) return
    removing.value = true
    try {
      await empresasApi.remove(deleting.value.id)
      const nombre = deleting.value.razon_social
      rows.value = rows.value.filter((row) => row.id !== deleting.value.id)
      total.value = Math.max(0, total.value - 1)
      confirmOpen.value = false
      notificarCambioPlataforma()
      alert.value = { type: 'success', message: `"${nombre}" fue eliminada definitivamente.` }
    } catch (error) {
      confirmOpen.value = false
      alert.value = { type: 'error', message: getErrorMessage(error) }
    } finally {
      removing.value = false
    }
  }

  async function crearEmpresa(payload) {
    crearSaving.value = true
    crearError.value = ''
    crearFieldErrors.value = {}
    try {
      const data = await registrar(payload)
      if (data?.empresa?.id) {
        await empresasApi.cambiarEstado(data.empresa.id, { estado: 'activa' })
      }
      crearOpen.value = false
      await load()
      notificarCambioPlataforma()
      alert.value = {
        type: 'success',
        message: `"${payload.razon_social}" fue creada y activada.`,
      }
    } catch (error) {
      const porCampo = erroresDelBackend(error)
      if (Object.keys(porCampo).length) crearFieldErrors.value = porCampo
      else crearError.value = getErrorMessage(error)
    } finally {
      crearSaving.value = false
    }
  }

  function abrirRechazo(row) {
    detalleOpen.value = false
    editOpen.value = false
    rechazoEmpresa.value = row
    motivoRechazo.value = ''
    rechazoError.value = ''
    rechazoOpen.value = true
  }

  function closeRechazo() {
    rechazoOpen.value = false
  }

  async function confirmarRechazo() {
    const motivo = motivoRechazo.value.trim()
    if (motivo.length < 10) {
      rechazoError.value = 'Escribe un motivo de al menos 10 caracteres.'
    } else if (motivo.length > 255) {
      rechazoError.value = 'El motivo no puede superar los 255 caracteres.'
    } else {
      rechazoError.value = ''
    }
    if (rechazoError.value) return

    rechazoSaving.value = true
    const ok = await cambiarEstado(
      rechazoEmpresa.value,
      'rechazada',
      `"${rechazoEmpresa.value.razon_social}" fue rechazada.`,
      { motivo_rechazo: motivo },
    )
    rechazoSaving.value = false
    if (ok) closeRechazo()
  }

  onMounted(load)

  return {
    rows,
    total,
    page,
    limit,
    q,
    estado,
    estadoOptions,
    loading,
    alert,
    rechazoOpen,
    rechazoEmpresa,
    motivoRechazo,
    rechazoError,
    rechazoSaving,
    rechazoValido,
    detalleOpen,
    detalleEmpresa,
    editOpen,
    editEmpresa,
    editForm,
    editSaving,
    crearOpen,
    crearSaving,
    crearError,
    crearFieldErrors,
    confirmOpen,
    deleting,
    removing,
    passwordOpen,
    passwordEmpresa,
    passwordForm,
    passwordSaving,
    load,
    aprobar,
    suspender,
    reactivar,
    abrirDetalle,
    closeDetalle,
    abrirEditar,
    closeEditar,
    guardarEdicion,
    abrirContrasena,
    closeContrasena,
    guardarContrasena,
    abrirCrear,
    closeCrear,
    crearEmpresa,
    askDelete,
    cancelDelete,
    confirmDelete,
    abrirRechazo,
    closeRechazo,
    confirmarRechazo,
  }
}
