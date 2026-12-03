<script setup>
import { formatearValor } from '../utils/formatoEstadisticas'

/**
 * Cinturón de KPIs del backend: chips compactos con título y valor formateado.
 * `alerta: true` los resalta en ámbar para las métricas que requieren atención.
 */
defineProps({
  kpis: { type: Array, default: () => [] },
})
</script>

<template>
  <div v-if="kpis.length" class="kpi-fila" data-test="kpi-fila">
    <article
      v-for="kpi in kpis"
      :key="kpi.clave ?? kpi.titulo"
      class="kpi-chip"
      :class="{ 'kpi-chip--alerta': kpi.alerta }"
    >
      <span class="kpi-chip__titulo">{{ kpi.titulo }}</span>
      <strong class="kpi-chip__valor num">
        {{ formatearValor(kpi.valor, kpi.sufijo, kpi.formato) }}
      </strong>
      <span v-if="kpi.alerta" class="kpi-chip__punto" aria-hidden="true"></span>
    </article>
  </div>
</template>

<style scoped>
.kpi-fila {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
}
.kpi-chip {
  position: relative;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  box-shadow: 0 1px 2px rgb(15 23 42 / 4%);
}
.kpi-chip--alerta {
  border-color: #fde68a;
  background: #fffbeb;
}
.kpi-chip__titulo {
  font-size: 0.78rem;
  color: #6b7280;
  font-weight: 600;
}
.kpi-chip__valor {
  font-size: 1.35rem;
  color: #111827;
  line-height: 1.1;
}
.kpi-chip--alerta .kpi-chip__valor { color: #92400e; }
.kpi-chip__punto {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f59e0b;
}
.num { font-variant-numeric: tabular-nums; }
</style>
