<script setup>
import PaginaCrud from '../../../shared/ui/PaginaCrud.vue'
import BotonLimpiarFiltros from '../../../shared/ui/BotonLimpiarFiltros.vue'
import EtiquetaEstado from '../../../shared/ui/EtiquetaEstado.vue'
import { computed, ref, watch } from 'vue'
import bodegasApi from '../api/bodegasApi'
import usuariosApi from '../api/usuariosApi'
import { useAuthStore } from '../../autenticacion/store/autenticacionStore'
import { useCrud } from '../composables/useCrud'
import { BODEGA_FIELDS } from '../utils/camposBodegas'
import MiEmpresaPanel from '../../empresas/components/MiEmpresaPanel.vue'
import EmpresaSelect from '../../empresas/components/EmpresaSelect.vue'
import { campoEmpresa, empresaParams, nombreEmpresaDe, useEmpresaFiltro } from '../../empresas/composables/useEmpresaFiltro'

const props = defineProps({
  hideHeader: { type: Boolean, default: false },
  fixedEmpresaId: { type: [Number, String], default: null },
})

// El admin asigna empresa y dueño; la empresa asigna dueño entre sus bodegueros.
const auth = useAuthStore()
const { esAdmin, empresaId, empresaOpciones } = useEmpresaFiltro()
const tieneEmpresaFija = computed(
  () => props.fixedEmpresaId !== null && props.fixedEmpresaId !== '',
)
watch(
  () => props.fixedEmpresaId,
  (val) => {
    if (val !== null && val !== '') empresaId.value = String(val)
  },
  { immediate: true },
)
const esEmpresa = computed(() => auth.role === 'empresa')
const puedeElegirDueno = computed(() => esAdmin.value || esEmpresa.value)
const bodeguerosLista = ref([])
const bodegueroOptions = ref([])

const columns = computed(() => [
  { key: 'nombre', label: 'Nombre' },
  ...(esAdmin.value && !tieneEmpresaFija.value ? [{ key: 'empresa_nombre', label: 'Empresa' }] : []),
  ...(puedeElegirDueno.value
    ? [{ key: 'bodeguero_nombre', label: 'Responsable' }]
    : [{ key: 'recibe_nombre', label: 'Responsable' }]),
  { key: 'ciudad', label: 'Ciudad' },
  { key: 'telefono', label: 'Teléfono' },
  { key: 'estado', label: 'Estado' },
])

function bodegueroSeleccionado(id = form.value?.bodeguero_id) {
  if (!id) return null
  return bodeguerosLista.value.find((u) => String(u.id) === String(id)) ?? null
}

const formFields = computed(() => {
  const idxRecibe = BODEGA_FIELDS.findIndex((f) => f.key === 'recibe_nombre')
  const generales = BODEGA_FIELDS.slice(0, idxRecibe)
  const opcionesBodeguero = [...bodegueroOptions.value]
  const asignadoId = editing.value?.bodeguero_id ?? editing.value?.bodeguero?.id
  if (
    asignadoId != null &&
    asignadoId !== '' &&
    !opcionesBodeguero.some((opt) => String(opt.value) === String(asignadoId))
  ) {
    opcionesBodeguero.unshift({
      value: String(asignadoId),
      label: editing.value?.bodeguero_nombre || `Bodeguero #${asignadoId}`,
    })
  }
  const dueno = puedeElegirDueno.value
    ? [
        {
          key: 'bodeguero_id',
          label: 'Bodeguero encargado',
          type: 'select',
          options: [{ value: '', label: 'Sin asignar' }, ...opcionesBodeguero],
          hint: 'Será el responsable de recibir en esta bodega.',
        },
      ]
    : []
  return [...(esAdmin.value && !tieneEmpresaFija.value ? [campoEmpresa(empresaOpciones.value)] : []), ...generales, ...dueno]
})

const emptyForm = () => Object.fromEntries(formFields.value.map((field) => [field.key, '']))
const formFromRow = (row) =>
  Object.fromEntries(
    formFields.value.map((field) => [
      field.key,
      field.key === 'bodeguero_id'
        ? String(row[field.key] ?? row.bodeguero?.id ?? '')
        : row[field.key] ?? '',
    ]),
  )

async function loadBodegueros(empresaObjetivo = empresaId.value) {
  if (!puedeElegirDueno.value) return
  try {
    // El dueño debe ser de la misma empresa que la bodega (400 si no).
    const params = { rol: 'bodeguero', page: 1, limit: 100 }
    if (esAdmin.value && empresaObjetivo) params.empresa_id = empresaObjetivo
    const result = await usuariosApi.list(params)
    bodeguerosLista.value = result.data ?? []
    bodegueroOptions.value = bodeguerosLista.value
      .filter((user) => user.estado !== false)
      .map((user) => ({
        value: user.id,
        label: user.nombre,
      }))
  } catch {
    bodeguerosLista.value = []
    bodegueroOptions.value = []
  }
}

// Al cambiar de empresa, los bodegueros disponibles deben ser solo los de ella.
watch(empresaId, (nueva) => {
  if (!modalOpen.value) loadBodegueros(nueva)
})

// Todos los datos son obligatorios: no filtramos vacíos para que el usuario
// vea el aviso en el campo en vez de un error raro del backend.
function cleanPayload(payload) {
  const limpio = Object.fromEntries(
    Object.entries(payload).filter(([key]) => key !== 'bodeguero_id'),
  )
  if (typeof limpio.codigo === 'string') limpio.codigo = limpio.codigo.trim().toUpperCase()
  if (tieneEmpresaFija.value) {
    limpio.empresa_id = Number(props.fixedEmpresaId)
  } else if (esAdmin.value && limpio.empresa_id !== undefined) {
    limpio.empresa_id = Number(limpio.empresa_id)
  }
  if (puedeElegirDueno.value && payload.bodeguero_id) {
    limpio.bodeguero_id = Number(payload.bodeguero_id)
    const bodeguero = bodegueroSeleccionado(payload.bodeguero_id)
    if (bodeguero) {
      limpio.recibe_nombre = bodeguero.nombre
      limpio.recibe_documento = bodeguero.numero_documento || limpio.telefono || '0000000'
      limpio.recibe_cargo = bodeguero.cargo || 'Bodeguero'
      limpio.recibe_telefono = bodeguero.telefono || limpio.telefono
    }
  } else {
    if (puedeElegirDueno.value && editing.value?.bodeguero_id != null) {
      // Al dejar "Sin asignar" en una edición, quitamos el dueño actual.
      limpio.bodeguero_id = null
    }
    limpio.recibe_nombre = editing.value?.recibe_nombre || limpio.nombre || 'Por asignar'
    limpio.recibe_documento = editing.value?.recibe_documento || limpio.telefono || '0000000'
    limpio.recibe_cargo = editing.value?.recibe_cargo || 'Por asignar'
    limpio.recibe_telefono = editing.value?.recibe_telefono || limpio.telefono
  }
  return limpio
}

const {
  canCreate, canEdit, canDelete, createLabel, confirmacion,
  rows, total, page, limit, q, loading, alert,
  modalOpen, editing, form, saving, confirmOpen, deleting, removing,
  openCreate, openEdit, save, askDelete, confirmDelete, toggleEstado,
} = useCrud({
  modulo: 'bodegas',
  api: bodegasApi,
  columns,
  fields: formFields,
  createLabel: 'Nueva bodega',
  emptyForm,
  formFromRow,
  cleanPayload,
  // El dueño puede venir como número o como string según el backend.
  normalizarCambio: (key, valor) =>
    key === 'bodeguero_id' || key === 'empresa_id' ? String(valor ?? '') : valor,
  duplicateMessage: 'Ya existe una bodega con ese nombre. Probá con otro.',
  mensajes: {
    creado: (clean) => `Bodega creada. "${clean.nombre}" ya está en la lista.`,
    actualizado: 'Bodega actualizada. Los cambios ya están guardados.',
    eliminado: 'Bodega eliminada. Ya no aparece en la lista.',
    sinCambios: 'No hay cambios: la bodega ya estaba guardada.',
    fallbackGuardar: 'No se pudo guardar la bodega.',
  },
  confirmacion: {
    titulo: 'Eliminar bodega',
    mensaje: 'La bodega se eliminará de forma permanente. Esta acción no se puede deshacer.',
  },
  paramsExtra: () => empresaParams(esAdmin.value, empresaId.value),
  filtros: [empresaId],
  transformarFila: (bodega) => ({
    ...bodega,
    bodeguero_nombre: bodega.bodeguero_nombre || bodega.recibe_nombre || 'Sin asignar',
  }),
  alMontar: () => loadBodegueros(),
})

// Al cambiar la empresa dentro del modal del admin, se recargan sus bodegueros.
watch(
  () => [modalOpen.value, form.value?.empresa_id],
  async ([abierto, empForm], [estabaAbierto, empAnterior]) => {
    if (!esAdmin.value || !abierto) return
    const empresaObjetivo = empForm || empresaId.value || ''
    await loadBodegueros(empresaObjetivo)
    if (
      estabaAbierto &&
      empForm !== empAnterior &&
      form.value?.bodeguero_id &&
      !bodegueroOptions.value.some((opt) => String(opt.value) === String(form.value.bodeguero_id))
    ) {
      form.value = { ...form.value, bodeguero_id: '' }
    }
  },
)
</script>

<template>
  <section class="bodegas-page">
    <MiEmpresaPanel v-if="esEmpresa && !props.hideHeader" />

    <PaginaCrud
      v-else
      :titulo="props.hideHeader ? '' : 'Bodegas'"
      :descripcion="props.hideHeader ? '' : 'Administra las bodegas y sus datos de contacto.'"
    :alert="alert"
    :columns="columns"
    :rows="rows"
    :total="total"
    :page="page"
    :limit="limit"
    :q="q"
    :loading="loading"
    :create-label="createLabel"
    :can-create="canCreate"
    :can-edit="canEdit"
    :can-delete="canDelete"
    :can-toggle-estado="true"
    :modal-open="modalOpen"
    :editing="editing"
    :fields="formFields"
    :form="form"
    :saving="saving"
    crear-titulo="Nueva bodega"
    editar-titulo="Editar bodega"
    crear-submit-label="Crear bodega"
    :confirm-open="confirmOpen"
    :confirm-titulo="confirmacion.titulo"
    :confirm-mensaje="confirmacion.mensaje"
    :deleting="deleting"
    :removing="removing"
    @update:q="q = $event"
    @update:page="page = $event"
    @create="openCreate"
    @edit="openEdit"
    @delete="askDelete"
    @toggle-estado="toggleEstado"
    @update:model-value="form = $event"
    @submit="save"
    @close-modal="modalOpen = false"
    @confirm="confirmDelete"
    @cancel="confirmOpen = false"
    @close-alert="alert = null"
  >
    <template #cell-estado="{ value }">
      <EtiquetaEstado :estado="value === false ? 'Inactiva' : 'Activa'" />
    </template>
    <template #cell-empresa_nombre="{ row }">
      <span>
        {{
          (row.empresa_nombre && row.empresa_nombre !== 'Sin empresa' ? row.empresa_nombre : '') ||
          row.empresa?.razon_social ||
          nombreEmpresaDe(empresaOpciones, row.empresa_id) ||
          (row.empresa_id ? `Empresa #${row.empresa_id}` : 'Sin empresa')
        }}
      </span>
    </template>
    <template #filter>
      <EmpresaSelect v-if="esAdmin && !tieneEmpresaFija" v-model="empresaId" :empresas="empresaOpciones" />
      <BotonLimpiarFiltros
        :visible="Boolean((!tieneEmpresaFija && empresaId) || q)"
        @click="if (!tieneEmpresaFija) empresaId = ''; q = ''"
      />
    </template>
  </PaginaCrud>
  </section>
</template>

<style scoped>
.bodegas-page { display: flex; flex-direction: column; gap: 16px; }
.bodegas-page__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.bodegas-page__header h1 { margin: 0; font-size: 1.5rem; }
.bodegas-page__header p { margin: 4px 0 0; color: #6b7280; font-size: 0.9rem; }
</style>
