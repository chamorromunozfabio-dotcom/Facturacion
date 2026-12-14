<script setup>
/** Filtros por estado y tipo del listado de facturas. */
defineProps({
  modelValue: { type: String, default: '' },
  options: { type: Array, default: () => [] },
  tipo: { type: String, default: '' },
})
defineEmits(['update:modelValue', 'update:tipo'])
</script>

<template>
  <label class="estado-filter">
    Tipo
    <select
      :value="tipo"
      data-test="tipo-filter"
      @change="$emit('update:tipo', $event.target.value)"
    >
      <option value="">Todos</option>
      <option value="venta">Venta</option>
      <option value="traslado">Traslado</option>
    </select>
  </label>

  <label class="estado-filter">
    Estado
    <select
      :value="modelValue"
      data-test="estado-filter"
      @change="$emit('update:modelValue', $event.target.value)"
    >
      <option value="">Todos</option>
      <option v-for="opt in options" :key="opt.value ?? opt" :value="opt.value ?? opt">
        {{ opt.label ?? opt }}
      </option>
    </select>
  </label>
</template>

<style scoped>
.estado-filter {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.9rem;
}

.estado-filter select {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 8px 10px;
}
</style>
