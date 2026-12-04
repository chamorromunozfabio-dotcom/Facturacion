import { computed, onActivated, onMounted, onUnmounted, ref, watch } from 'vue'
import estadisticasApi from '../api/estadisticasApi'
import { getErrorMessage } from '../../../shared/api/clienteHttp'
import { suscribirCambioPlataforma } from '../../../shared/utils/eventosPlataforma'
import { useAuthStore } from '../../auth/store/authStore'
import {
  esSerieBarras,
  esSerieLinea,
  normalizarResumen,
  rangoInvalido,
  rangoPorDefecto,
  rangoPreset,
} from '../utils/formatoEstadisticas'

const DESCRIPCIONES_ROL = {
  admin: 'Métricas globales de empresas, clientes y operación de la plataforma.',
  empresa: 'Rendimiento consolidado de tus bodegas, entregas y motivos de rechazo.',
  bodeguero: 'Control diario de despachos, firmas pendientes y actividad de tu bodega.',
  cliente: 'Historial personal de facturas recibidas, pendientes y rechazos.',
}

const CONTEXTO_ROL = {
  admin: { badge: 'Visión global SaaS', tendencia: 'Evolución global de entregas' },
  empresa: { badge: 'Gestión de empresa', tendencia: 'Tendencia de entregas vs. rechazos' },
  bodeguero: { badge: 'Operación de bodega', tendencia: 'Despachos diarios de tu bodega' },
  cliente: { badge: 'Mis compras y entregas', tendencia: 'Historial de tus entregas' },
}

// Roles personalizados (ej. "auditor"): el backend les manda el panel del
// bodeguero, pero ven todas las facturas que sus permisos les dejan, sin tener
// una bodega propia. Los textos evitan decir "tu bodega" para no confundir.

// El backend no devuelve `estados` en `filtros_disponibles`: son fijos por rol.
const ESTADOS_POR_ROL = {
  admin: [
    { value: 'activa', label: 'Activas' },
    { value: 'pendiente', label: 'Pendientes' },
    { value: 'suspendida', label: 'Suspendidas' },
    { value: 'rechazada', label: 'Rechazadas' },
  ],
  empresa: [],
  bodeguero: [
    { value: 'pendientes', label: 'Pendientes' },
    { value: 'completadas', label: 'Completadas' },
    { value: 'rechazadas', label: 'Rechazadas' },
  ],
  cliente: [
    { value: 'pendientes', label: 'Pendientes' },
    { value: 'aceptadas', label: 'Aceptadas' },
    { value: 'rechazadas', label: 'Rechazadas' },
  ],
}

/**
 * Estado del panel: rango de fechas, filtros adaptativos por rol, carga y presentación.
 * Qué datos y opciones llegan lo decide el backend según el token en `GET /estadisticas/resumen`.
 */
export function useEstadisticas() {
  const auth = useAuthStore()

  const descripcion = computed(() => {
    if (DESCRIPCIONES_ROL[auth.role]) return DESCRIPCIONES_ROL[auth.role]
    return 'Resumen operativo consolidado: todas las facturas que tus permisos te dejan ver, sin una bodega asignada.'
  })
  const contextoRol = computed(() => {
    if (CONTEXTO_ROL[auth.role]) return CONTEXTO_ROL[auth.role]
    return { badge: 'Visión consolidada', tendencia: '' }
  })

  const desde = ref('')
  const hasta = ref('')
  const empresaId = ref('')
  const bodegaId = ref('')
  const bodegueroId = ref('')
  const tipoId = ref('')
  const estado = ref('')

  const resumen = ref(normalizarResumen(null))
  const loading = ref(false)
  const error = ref('')

  const invalido = computed(() => rangoInvalido(desde.value, hasta.value))
  const generadoPara = computed(() => resumen.value.generado_para || auth.role || 'cliente')
  const filtrosDisponibles = computed(() => {
    const base = resumen.value.filtros_disponibles
    const estadosCrudos = base.estados.length ? base.estados : ESTADOS_POR_ROL[auth.role] ?? []
    const estados = estadosCrudos.filter((item) => {
      const val = String(item?.value ?? item ?? '').trim().toLowerCase()
      return val && val !== 'todas'
    })
    return { ...base, estados }
  })

  const hayFiltrosActivos = computed(() =>
    Boolean(
      empresaId.value ||
        bodegaId.value ||
        bodegueroId.value ||
        tipoId.value ||
        estado.value ||
        desde.value ||
        hasta.value,
    ),
  )

  // Cada perfil tiene sus propios bloques: solo decimos "sin datos" cuando el
  // perfil activo no trae NINGUNO. Un bloque vacío no oculta los demás, y cada
  // dashboard muestra además sus estados vacíos por sección.
  const HAY_DATOS_POR_PERFIL = {
    admin: (r) =>
      Boolean(r.gobernanza) || Boolean(r.salud_ciclo) || (r.ranking_empresas?.length ?? 0) > 0,
    empresa: (r) =>
      (r.sucursales?.length ?? 0) > 0 ||
      (r.ranking_bodegueros?.length ?? 0) > 0 ||
      (r.por_tipo?.length ?? 0) > 0,
    bodeguero: (r) =>
      Boolean(r.meta_turno) ||
      Boolean(r.cola_operativa) ||
      (r.incidencias_recientes?.length ?? 0) > 0,
    cliente: (r) =>
      Boolean(r.accion_requerida) ||
      Boolean(r.resumen_personal) ||
      (r.proveedores?.length ?? 0) > 0 ||
      (r.ultimos_movimientos?.length ?? 0) > 0,
  }

  const sinDatos = computed(() => {
    if (loading.value || error.value) return false
    const revisar = HAY_DATOS_POR_PERFIL[generadoPara.value] ?? HAY_DATOS_POR_PERFIL.bodeguero
    return !revisar(resumen.value)
  })

  function construirParams() {
    const params = {}
    if (desde.value) params.fecha_inicio = desde.value
    if (hasta.value) params.fecha_fin = hasta.value
    if (empresaId.value) params.empresa_id = Number(empresaId.value)
    if (bodegaId.value) params.bodega_id = Number(bodegaId.value)
    if (bodegueroId.value) params.bodeguero_id = Number(bodegueroId.value)
    if (tipoId.value) params.tipo_id = Number(tipoId.value)
    if (estado.value) params.estado = estado.value
    return params
  }

  async function cargar() {
    if (invalido.value) return
    loading.value = true
    error.value = ''
    try {
      const data = await estadisticasApi.getResumen(construirParams())
      resumen.value = normalizarResumen(data)
    } catch (e) {
      error.value = getErrorMessage(e)
    } finally {
      loading.value = false
    }
  }

  function aplicarPreset(dias) {
    const rango = rangoPreset(dias)
    desde.value = rango.desde
    hasta.value = rango.hasta
  }

  function limpiarFiltros() {
    desde.value = ''
    hasta.value = ''
    empresaId.value = ''
    bodegaId.value = ''
    bodegueroId.value = ''
    tipoId.value = ''
    estado.value = ''
  }

  let desuscribir = null
  const alVolverFoco = () => {
    if (document.visibilityState === 'visible') cargar()
  }

  onMounted(() => {
    cargar()
    desuscribir = suscribirCambioPlataforma(cargar)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', alVolverFoco)
    }
  })
  onActivated(cargar)
  onUnmounted(() => {
    if (desuscribir) desuscribir()
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', alVolverFoco)
    }
  })
  watch([desde, hasta, empresaId, bodegaId, bodegueroId, tipoId, estado], () => cargar())

  return {
    auth,
    descripcion,
    contextoRol,
    generadoPara,
    desde,
    hasta,
    empresaId,
    bodegaId,
    bodegueroId,
    tipoId,
    estado,
    invalido,
    loading,
    error,
    resumen,
    filtrosDisponibles,
    hayFiltrosActivos,
    sinDatos,
    cargar,
    aplicarPreset,
    limpiarFiltros,
  }
}
