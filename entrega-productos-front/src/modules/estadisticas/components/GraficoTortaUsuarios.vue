<script setup>
import { computed } from 'vue'
import { Users } from '@lucide/vue'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Doughnut } from 'vue-chartjs'
import { pluginValoresDoughnut } from '../utils/complementosGraficos'

ChartJS.register(ArcElement, Tooltip, Legend, pluginValoresDoughnut)

const props = defineProps({
  titulo: { type: String, default: 'Usuarios por rol' },
  roles: {
    type: Object,
    default: () => ({}),
  },
})

const ORDEN_ROLES = [
  { key: 'admin', label: 'Admin', color: '#6366f1' },
  { key: 'empresa', label: 'Empresa', color: '#2563eb' },
  { key: 'bodeguero', label: 'Bodeguero', color: '#f59e0b' },
]

const COLORES_EXTRA = ['#10b981', '#ec4899', '#14b8a6', '#8b5cf6']

const items = computed(() => {
  const fuente = props.roles ?? {}
  const base = ORDEN_ROLES.map((item) => {
    const val = Number(fuente[item.key] ?? 0)
    return { ...item, valor: Math.max(0, Number.isFinite(val) ? val : 0) }
  })
  const clavesBase = new Set([...ORDEN_ROLES.map((r) => r.key), 'cliente'])
  const extras = Object.entries(fuente)
    .filter(([key, val]) => !clavesBase.has(key) && Number(val ?? 0) > 0)
    .map(([key, val], idx) => ({
      key,
      label: key.charAt(0).toUpperCase() + key.slice(1),
      color: COLORES_EXTRA[idx % COLORES_EXTRA.length],
      valor: Math.max(0, Number(val) || 0),
    }))
  return [...base, ...extras]
})

const total = computed(() => items.value.reduce((acc, item) => acc + item.valor, 0))
const chartKey = computed(() => items.value.map((i) => `${i.key}:${i.valor}`).join('|'))

const chartData = computed(() => ({
  labels: items.value.map((i) => i.label),
  datasets: [
    {
      data: items.value.map((i) => i.valor),
      backgroundColor: items.value.map((i) => i.color),
      borderWidth: 2,
      borderColor: '#ffffff',
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '56%',
  plugins: {
    legend: {
      position: 'bottom',
      labels: { boxWidth: 12, padding: 12 },
    },
  },
}
</script>

<template>
  <section class="panel-torta" data-test="torta-usuarios">
    <header class="panel-torta__head">
      <h2><Users :size="18" aria-hidden="true" /> {{ titulo }}</h2>
      <small class="num">Total: {{ total }}</small>
    </header>

    <div v-if="total > 0" class="panel-torta__canvas">
      <Doughnut :key="chartKey" :data="chartData" :options="chartOptions" />
    </div>
    <p v-else class="vacio">Sin usuarios registrados para graficar.</p>
  </section>
</template>

<style scoped>
.panel-torta {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.panel-torta__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
h2 {
  margin: 0;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}
small {
  color: #6b7280;
  font-weight: 600;
}
.panel-torta__canvas {
  position: relative;
  width: 100%;
  height: 240px;
  min-height: 240px;
}
.vacio {
  margin: 0;
  color: #6b7280;
  font-size: 0.9rem;
}
.num {
  font-variant-numeric: tabular-nums;
}
</style>
