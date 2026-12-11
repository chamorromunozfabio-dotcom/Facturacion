<script setup>
defineProps({
  modelValue: { type: String, required: true },
  options: { type: Array, required: true },
  label: { type: String, default: 'Secciones' },
})
defineEmits(['update:modelValue'])
</script>

<template>
  <div class="segmented" role="tablist" :aria-label="label">
    <button
      v-for="opt in options"
      :key="opt.value"
      type="button"
      role="tab"
      :data-test="`tab-${opt.value}`"
      class="segmented__btn"
      :class="{ 'segmented__btn--activo': modelValue === opt.value }"
      :aria-selected="modelValue === opt.value"
      @click="$emit('update:modelValue', opt.value)"
    >
      {{ opt.label }}
    </button>
  </div>
</template>

<style scoped>
.segmented {
  display: inline-flex;
  align-items: center;
  height: 40px;
  padding: 3px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  background: #f3f4f6;
  gap: 2px;
}

.segmented__btn {
  height: 100%;
  border: 0;
  background: transparent;
  color: #4b5563;
  border-radius: 6px;
  padding: 0 12px;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.segmented__btn--activo {
  background: #ffffff;
  color: #111827;
  box-shadow: 0 1px 2px rgb(0 0 0 / 8%);
}
</style>
