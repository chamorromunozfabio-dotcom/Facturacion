<script setup>
import { RotateCcw } from '@lucide/vue'

/** Botón compacto con icono para limpiar filtros activos en cualquier módulo. */
defineProps({
  visible: { type: Boolean, default: false },
  title: { type: String, default: 'Limpiar filtros' },
})

defineEmits(['click'])
</script>

<template>
  <button
    v-if="visible"
    type="button"
    class="btn-limpiar-icono"
    data-test="limpiar-filtros"
    :title="title"
    :aria-label="title"
    @click="$emit('click')"
  >
    <RotateCcw :size="16" aria-hidden="true" />
  </button>
</template>

<style scoped>
.btn-limpiar-icono {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  min-height: 40px;
  border: 1px solid #d1d5db;
  background: #fff;
  color: #4b5563;
  border-radius: 8px;
  cursor: pointer;
  flex-shrink: 0;
}

.btn-limpiar-icono:hover {
  background: #f3f4f6;
  color: #111827;
}
</style>
