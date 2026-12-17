<script setup>
import { computed } from 'vue'
import { FileDown } from '@lucide/vue'
import ModalBase from '../../../shared/ui/ModalBase.vue'
import { useAccesibilidadModal } from '../../../shared/composables/useAccesibilidadModal'

/** Modal para previsualizar el PDF de una factura antes de descargarlo. */
const props = defineProps({
  open: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  pdfUrl: { type: String, default: '' },
  factura: { type: Object, default: null },
})

const emit = defineEmits(['close', 'descargar'])
useAccesibilidadModal(computed(() => props.open), () => emit('close'))
</script>

<template>
  <ModalBase
    :open="open"
    test-id="pdf-modal"
    label="Vista previa PDF"
    @close="emit('close')"
  >
    <header class="modal__header">
      <h2>PDF — {{ factura?.numero || 'Factura' }}</h2>
      <button
        data-test="pdf-close"
        type="button"
        class="modal__close"
        aria-label="Cerrar vista previa PDF"
        @click="emit('close')"
      >×</button>
    </header>
    <div class="modal__body">
      <p v-if="loading" class="estado">Cargando vista previa del PDF...</p>
      <p v-else-if="error" class="estado estado--error">{{ error }}</p>
      <iframe
        v-else-if="pdfUrl"
        :src="pdfUrl"
        class="pdf-frame"
        title="Vista previa de factura en PDF"
        data-test="pdf-iframe"
      />
      <p v-else class="estado">
        Vista previa disponible en entorno con API real; puedes descargarlo con el botón inferior.
      </p>
    </div>
    <footer class="modal__footer">
      <button type="button" class="btn" data-test="pdf-cerrar-btn" @click="emit('close')">
        Cerrar
      </button>
      <button
        v-if="factura"
        type="button"
        class="btn btn--primary"
        data-test="pdf-descargar"
        @click="emit('descargar', factura)"
      >
        <FileDown :size="15" aria-hidden="true" />
        <span>Descargar PDF</span>
      </button>
    </footer>
  </ModalBase>
</template>

<style scoped>
.modal__header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #e5e7eb; }
h2 { margin: 0; font-size: 1.1rem; }
.modal__close { border: 0; background: transparent; font-size: 1.6rem; cursor: pointer; color: #6b7280; }
.modal__body { padding: 16px 20px; }
.pdf-frame { width: 100%; height: 65vh; border: 1px solid #e5e7eb; border-radius: 8px; background: #f9fafb; }
.estado { margin: 0; color: #6b7280; font-size: 0.9rem; }
.estado--error { color: #b91c1c; }
.modal__footer { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px; border-top: 1px solid #e5e7eb; }
.btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid #d1d5db; background: #fff; border-radius: 8px; padding: 8px 14px; cursor: pointer; font-weight: 600; }
.btn--primary { background: #2563eb; border-color: #2563eb; color: #fff; }
</style>
