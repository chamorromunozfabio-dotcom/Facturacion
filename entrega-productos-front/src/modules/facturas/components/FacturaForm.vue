<script setup>
import { computed, ref, watch } from 'vue'
import ModalBase from '../../../shared/ui/ModalBase.vue'
import { useAccesibilidadModal } from '../../../shared/composables/useAccesibilidadModal'
import { useFacturaForm } from '../composables/useFacturaForm'
import FacturaDatosGenerales from './FacturaDatosGenerales.vue'
import FacturaProductos from './FacturaProductos.vue'
import { IVAS } from '../utils/validacionFactura'

const props = defineProps({
  open: { type: Boolean, default: false },
  titulo: { type: String, default: 'Nueva factura' },
  modelValue: { type: Object, default: () => ({}) },
  clientes: { type: Array, default: () => [] },
  clienteQuery: { type: String, default: '' },
  empresas: { type: Array, default: () => [] },
  bodegas: { type: Array, default: () => [] },
  bodegasDestino: { type: Array, default: null },
  tipos: { type: Array, default: () => [] },
  submitLabel: { type: String, default: 'Guardar' },
  loading: { type: Boolean, default: false },
  serverErrors: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['update:modelValue', 'submit', 'close', 'buscar-cliente', 'bodega-origen-change'])
useAccesibilidadModal(computed(() => props.open), () => emit('close'))

const {
  form,
  errores,
  tiposDisponibles,
  tieneTipo,
  esCredito,
  formularioValido,
  addLinea,
  removeLinea,
  onTipoChange,
  marca,
  handleSubmit,
} = useFacturaForm(props, emit)

const empresaSeleccionada = ref('')
const inicialSnapshot = ref('')

function sincronizarEmpresa() {
  if (!props.empresas.length) {
    empresaSeleccionada.value = ''
    return
  }
  const bodegaActual = props.bodegas.find((b) => String(b.id) === String(form.bodega_id))
  empresaSeleccionada.value = String(bodegaActual?.empresa_id ?? props.modelValue?.empresa_id ?? '')
}

watch(() => props.open, (abierto) => {
  if (abierto) {
    sincronizarEmpresa()
    inicialSnapshot.value = props.modelValue?.id ? JSON.stringify(form) : ''
  }
}, { immediate: true })

const sinCambios = computed(
  () => Boolean(props.modelValue?.id) && JSON.stringify(form) === inicialSnapshot.value,
)

watch(empresaSeleccionada, (nueva) => {
  if (!props.empresas.length || !form.bodega_id) return
  const bodegaActual = props.bodegas.find((b) => String(b.id) === String(form.bodega_id))
  if (bodegaActual && String(bodegaActual.empresa_id) !== String(nueva)) {
    form.bodega_id = ''
    marca('bodega_id')
  }
})

const bodegasFiltradas = computed(() => {
  if (!props.empresas.length || !empresaSeleccionada.value) return props.bodegas
  return props.bodegas.filter((b) => String(b.empresa_id) === String(empresaSeleccionada.value))
})

watch(
  bodegasFiltradas,
  (lista) => {
    if (props.open && form.tipo_factura === 'traslado' && !form.bodega_id && lista.length === 1) {
      form.bodega_id = lista[0].id
    }
  },
  { immediate: true },
)

watch(
  () => form.bodega_id,
  (nueva) => {
    if (form.tipo_factura === 'traslado') {
      if (String(form.bodega_destino_id) === String(nueva)) {
        form.bodega_destino_id = ''
        marca('bodega_destino_id')
      }
      emit('bodega-origen-change', nueva)
    }
  },
)

const previewTotales = computed(() => {
  let subtotal = 0
  let descuento = 0
  let iva = 0
  for (const linea of form.detalle ?? []) {
    const cant = Number(linea.cantidad) || 0
    const precio = Number(linea.precio_unitario) || 0
    const dtoPct = Math.min(100, Math.max(0, Number(linea.descuento_porcentaje) || 0))
    const ivaPct = Math.max(0, Number(linea.iva_porcentaje) || 0)
    const bruto = cant * precio
    const dto = (bruto * dtoPct) / 100
    const base = bruto - dto
    subtotal += bruto
    descuento += dto
    iva += (base * ivaPct) / 100
  }
  return {
    subtotal,
    descuento,
    iva,
    total: subtotal - descuento + iva,
  }
})

const moneda = (n) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0)
</script>

<template>
  <ModalBase
    :open="open"
    test-id="factura-form"
    :label="titulo"
    max-width="min(1080px, 95vw)"
    @close="emit('close')"
  >
    <header class="modal__header">
      <h2>{{ titulo }}</h2>
      <button
        data-test="close-x"
        type="button"
        class="modal__close"
        aria-label="Cerrar formulario"
        @click="emit('close')"
      >×</button>
    </header>

    <form class="modal__body" novalidate @submit.prevent="handleSubmit">
      <FacturaDatosGenerales
        :form="form"
        :errores="errores"
        :clientes="clientes"
        :cliente-query="clienteQuery"
        :empresas="empresas"
        v-model:empresa-id="empresaSeleccionada"
        :bodegas="bodegasFiltradas"
        :bodegas-destino="bodegasDestino"
        :es-credito="esCredito"
        @marcar="marca"
        @buscar-cliente="emit('buscar-cliente', $event)"
      />

      <FacturaProductos
        :lineas="form.detalle"
        :errores="errores"
        :tipos-disponibles="tiposDisponibles"
        :tiene-tipo="tieneTipo"
        :bodega-id="form.bodega_id"
        :ivas="IVAS"
        @add="addLinea"
        @remove="removeLinea"
        @select-tipo="onTipoChange($event.linea, $event.tipo, $event.index)"
        @marcar="marca"
      />

      <section class="preview-totales" data-test="factura-preview-totales">
        <div>
          <span>Subtotal</span>
          <strong>{{ moneda(previewTotales.subtotal) }}</strong>
        </div>
        <div>
          <span>Descuentos</span>
          <strong>-{{ moneda(previewTotales.descuento) }}</strong>
        </div>
        <div>
          <span>IVA</span>
          <strong>{{ moneda(previewTotales.iva) }}</strong>
        </div>
        <div class="preview-totales__total">
          <span>Total estimado</span>
          <strong>{{ moneda(previewTotales.total) }}</strong>
        </div>
      </section>

      <footer class="modal__footer">
        <small v-if="!formularioValido && !loading" class="campo-hint form-hint" data-test="form-hint">
          Completa los campos marcados para guardar.
        </small>
        <button data-test="cancel" type="button" class="btn" @click="emit('close')">Cancelar</button>
        <button data-test="submit" type="submit" class="btn btn--primary" :disabled="loading || !formularioValido || sinCambios">
          {{ loading ? 'Guardando...' : submitLabel }}
        </button>
      </footer>
    </form>
  </ModalBase>
</template>

<style scoped>
.modal__header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #e5e7eb; }
h2 { margin: 0; font-size: 1.1rem; }
.modal__close { border: 0; background: transparent; font-size: 1.6rem; cursor: pointer; color: #6b7280; }
.modal__body { padding: 20px; }
.preview-totales {
  margin-top: 16px;
  padding: 12px 16px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  font-variant-numeric: tabular-nums;
}
.preview-totales div { display: flex; flex-direction: column; gap: 2px; font-size: 0.82rem; color: #475569; }
.preview-totales strong { font-size: 0.95rem; color: #0f172a; }
.preview-totales__total strong { font-size: 1.05rem; color: #1d4ed8; }
.modal__footer {
  position: sticky;
  bottom: 0;
  background: #fff;
  border-top: 1px solid #e5e7eb;
  padding: 12px 20px;
  margin: 16px -20px -20px;
  z-index: 2;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.btn { border: 1px solid #d1d5db; background: #fff; border-radius: 8px; padding: 8px 14px; cursor: pointer; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn--primary { background: #4f46e5; border-color: #4f46e5; color: #fff; }
.modal__footer .form-hint { margin-right: auto; align-self: center; color: #92400e; font-size: 0.8rem; }

@media (max-width: 700px) {
  .modal__body { padding: 14px; }
}
</style>
