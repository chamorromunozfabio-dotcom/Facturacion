<script setup>
import { computed } from 'vue'
import { Check, FileDown, PackageCheck, Pencil, Trash2, Truck, X } from '@lucide/vue'
import FacturaDetalleContenido from './FacturaDetalleContenido.vue'
import ModalBase from '../../../shared/ui/ModalBase.vue'
import { useModalA11y } from '../../../shared/composables/useModalA11y'

/**
 * Diálogo con el detalle de una factura. Concentra todas las acciones de la
 * fila según el estado y el permiso: entregar, aceptar, rechazar, recibir,
 * editar y eliminar. La fila de la tabla solo trae "Ver" y "PDF".
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  factura: { type: Object, default: null },
  mostrarEmpresa: { type: Boolean, default: false },
  esCliente: { type: Boolean, default: false },
  canAceptar: { type: Boolean, default: false },
  canRechazar: { type: Boolean, default: false },
  canEntregar: { type: Boolean, default: false },
  canRecibir: { type: Boolean, default: false },
  canEdit: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  canPdf: { type: Boolean, default: false },
})

const emit = defineEmits([
  'close',
  'aceptar',
  'rechazar',
  'entregar',
  'recibir',
  'editar',
  'eliminar',
  'pdf',
])

useModalA11y(computed(() => props.open), () => emit('close'))

const esPendiente = (estado) =>
  estado === 'pendiente' || estado === 'entregada' || estado === 'emitida'

const hayAcciones = computed(() => {
  const factura = props.factura
  if (!factura || props.loading) return false
  const pendiente = esPendiente(factura.estado)
  return (
    props.canPdf ||
    (props.canEntregar && pendiente) ||
    (props.canAceptar && pendiente) ||
    (props.canRechazar && pendiente) ||
    (props.canRecibir && pendiente) ||
    (props.canEdit && pendiente) ||
    (props.canDelete && pendiente)
  )
})
</script>

<template>
  <ModalBase
    :open="open"
    test-id="detail-modal"
    label="Detalle de factura"
    max-width="min(1080px, 95vw)"
    @close="emit('close')"
  >
    <header class="modal__header">
      <h2>Detalle de factura</h2>
      <button
        data-test="detail-close"
        type="button"
        class="modal__close"
        aria-label="Cerrar detalle"
        @click="emit('close')"
      >×</button>
    </header>
    <div class="modal__body">
      <p v-if="loading">Cargando detalle...</p>
      <template v-else-if="factura">
        <p
          v-if="esPendiente(factura.estado)"
          class="nota-pendiente"
          data-test="nota-pendiente"
        >
          Factura pendiente de confirmación / entrega.
        </p>
        <FacturaDetalleContenido :factura="factura" :mostrar-empresa="mostrarEmpresa" :es-cliente="esCliente" />
      </template>
    </div>
    <footer v-if="hayAcciones" class="modal__footer">
      <button
        v-if="canPdf"
        type="button"
        class="btn"
        data-test="detail-pdf"
        @click="emit('pdf', factura)"
      >
        <FileDown :size="14" aria-hidden="true" /><span>PDF</span>
      </button>
      <button
        v-if="canEntregar && esPendiente(factura.estado)"
        type="button"
        class="btn"
        data-test="detail-entregar"
        @click="emit('entregar', factura)"
      >
        <Truck :size="14" aria-hidden="true" /><span>Entregar</span>
      </button>
      <button
        v-if="canAceptar && esPendiente(factura.estado)"
        type="button"
        class="btn btn--primary"
        data-test="detail-aceptar"
        @click="emit('aceptar', factura)"
      >
        <Check :size="14" aria-hidden="true" /><span>Aceptar</span>
      </button>
      <button
        v-if="canRechazar && esPendiente(factura.estado)"
        type="button"
        class="btn btn--danger"
        data-test="detail-rechazar"
        @click="emit('rechazar', factura)"
      >
        <X :size="14" aria-hidden="true" /><span>Rechazar</span>
      </button>
      <button
        v-if="canRecibir && esPendiente(factura.estado)"
        type="button"
        class="btn"
        data-test="detail-recibir"
        @click="emit('recibir', factura)"
      >
        <PackageCheck :size="14" aria-hidden="true" /><span>Completar</span>
      </button>
      <button
        v-if="canEdit && esPendiente(factura.estado)"
        type="button"
        class="btn"
        data-test="detail-editar"
        @click="emit('editar', factura)"
      >
        <Pencil :size="14" aria-hidden="true" /><span>Editar</span>
      </button>
      <button
        v-if="canDelete && esPendiente(factura.estado)"
        type="button"
        class="btn btn--danger"
        data-test="detail-eliminar"
        @click="emit('eliminar', factura)"
      >
        <Trash2 :size="14" aria-hidden="true" /><span>Eliminar</span>
      </button>
    </footer>
  </ModalBase>
</template>

<style scoped>
.modal__header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #e5e7eb; }
h2 { margin: 0; font-size: 1.1rem; }
.modal__close { border: 0; background: transparent; font-size: 1.6rem; cursor: pointer; color: #6b7280; }
.modal__body { padding: 20px; }
.nota-pendiente { margin: 0 0 12px; padding: 10px 12px; border-radius: 8px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; font-size: 0.85rem; }
.modal__footer { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; padding: 12px 20px; border-top: 1px solid #e5e7eb; }
.btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid #d1d5db; background: #fff; color: #374151; border-radius: 8px; padding: 8px 14px; cursor: pointer; font-weight: 600; }
.btn--primary { background: #2563eb; border-color: #2563eb; color: #fff; }
.btn--danger { background: #dc2626; border-color: #dc2626; color: #fff; }
p { margin: 4px 0 0; color: #6b7280; font-size: 0.9rem; }
</style>
