<script setup>
import { computed } from 'vue'
import { PieChart } from '@lucide/vue'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Doughnut } from 'vue-chartjs'
import { pluginValoresDoughnut } from '../utils/chartPlugins'

ChartJS.register(ArcElement, Tooltip, Legend, pluginValoresDoughnut)

const props = defineProps({
  titulo: { type: String, default: 'Distribución por estado de factura' },
  esCliente: { type: Boolean, default: false },
  estados: {
    type: Object,
    default: () => ({}),
  },
})

const ORDEN_ESTADOS = [
  { key: 'emitida', label: 'Emitida', color: '#3b82f6' },
  { key: 'pendiente', label: 'Pendiente', color: '#f59e0b' },
  { key: 'firmada', label: 'Firmada', color: '#10b981' },
  { key: 'recibida', label: 'Completada', color: '#059669' },
  { key: 'rechazada', label: 'Rechazada', color: '#ef4444' },
]

const items = computed(() => {
  const fuente = props.estados ?? {}
  if (props.esCliente) {
    return [
      {
        key: 'pendiente',
        label: 'Pendiente',
        color: '#f59e0b',
        valor: Math.max(0, Number(fuente.pendiente ?? fuente.entregada ?? 0) || 0),
      },
      {
        key: 'completada',
        label: 'Completada',
        color: '#059669',
        valor: Math.max(0, (Number(fuente.firmada ?? 0) || 0) + (Number(fuente.recibida ?? 0) || 0)),
      },
      {
        key: 'rechazada',
        label: 'Rechazada',
        color: '#ef4444',
        valor: Math.max(0, Number(fuente.rechazada ?? 0) || 0),
      },
    ]
  }
  return ORDEN_ESTADOS.map((item) => {
    const val =
      item.key === 'pendiente'
        ? Number(fuente.pendiente ?? fuente.entregada ?? 0)
        : Number(fuente[item.key] ?? 0)
    return { ...item, valor: Math.max(0, Number.isFinite(val) ? val : 0) }
  })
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
  <section class="panel-torta" data-test="torta-estados">
    <header class="panel-torta__head">
      <h2><PieChart :size="18" aria-hidden="true" /> {{ titulo }}</h2>
      <small class="num">Total: {{ total }}</small>
    </header>

    <div v-if="total > 0" class="panel-torta__canvas">
      <Doughnut :key="chartKey" :data="chartData" :options="chartOptions" />
    </div>
    <p v-else class="vacio">Sin facturas registradas para graficar por estado.</p>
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
