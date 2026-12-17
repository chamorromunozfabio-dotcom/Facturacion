<script setup>
import { computed } from 'vue'
import { Package } from '@lucide/vue'
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar, Doughnut } from 'vue-chartjs'
import { pluginValoresBarras, pluginValoresDoughnut } from '../utils/complementosGraficos'

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  pluginValoresDoughnut,
  pluginValoresBarras,
)

const props = defineProps({
  titulo: { type: String, default: 'Productos más facturados' },
  tipo: { type: String, default: 'bar' },
  productos: {
    type: Array,
    default: () => [],
  },
})

const PALETA = ['#2563eb', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#14b8a6']
const formateador = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

const usaMonto = computed(() =>
  (props.productos ?? []).some((p) => Number(p?.monto ?? p?.total_vendido ?? 0) > 0),
)

const items = computed(() => {
  const lista = (props.productos ?? [])
    .map((p, idx) => {
      const monto = Math.max(0, Number(p?.monto ?? p?.total_vendido ?? 0) || 0)
      const cantidad = Math.max(0, Number(p?.cantidad ?? p?.valor ?? 0) || 0)
      return {
        nombre: p?.nombre ?? p?.tipo ?? `Categoría ${idx + 1}`,
        valor: usaMonto.value ? monto : cantidad,
        porcentaje: Number(p?.porcentaje ?? 0),
        color: PALETA[idx % PALETA.length],
      }
    })
    .filter((p) => p.valor > 0)

  const suma = lista.reduce((acc, item) => acc + item.valor, 0) || 1
  return lista.map((item) => ({
    ...item,
    porcentaje: item.porcentaje > 0 ? item.porcentaje : Number(((item.valor / suma) * 100).toFixed(1)),
  }))
})

const total = computed(() => items.value.reduce((acc, item) => acc + item.valor, 0))
const totalTexto = computed(() =>
  usaMonto.value ? `$${formateador.format(total.value)}` : formateador.format(total.value),
)
const chartKey = computed(() => items.value.map((i) => `${i.nombre}:${i.valor}`).join('|'))

const chartData = computed(() => ({
  labels: items.value.map((i) =>
    usaMonto.value
      ? `${i.nombre} ($${formateador.format(i.valor)} · ${i.porcentaje}%)`
      : `${i.nombre} (${i.porcentaje}%)`,
  ),
  datasets: [
    {
      data: items.value.map((i) => i.valor),
      backgroundColor: items.value.map((i) => i.color),
      borderWidth: 2,
      borderColor: '#ffffff',
    },
  ],
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '56%',
  plugins: {
    legend: {
      position: 'bottom',
      labels: { boxWidth: 12, padding: 12 },
    },
    valoresDoughnut: { moneda: usaMonto.value },
  },
}))

const barChartData = computed(() => ({
  labels: items.value.map((i) => i.nombre),
  datasets: [
    {
      label: usaMonto.value ? 'Total facturado' : 'Cantidad',
      data: items.value.map((i) => i.valor),
      backgroundColor: items.value.map((i) => i.color),
      borderRadius: 6,
      maxBarThickness: 28,
    },
  ],
}))

const barChartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  indexAxis: 'y',
  layout: { padding: { right: 80 } },
  plugins: {
    legend: { display: false },
    valoresBarras: { moneda: usaMonto.value },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const item = items.value[ctx.dataIndex]
          const val = formateador.format(ctx.parsed.x ?? 0)
          const prefijo = usaMonto.value ? `$${val}` : `${val} uds.`
          return item ? ` ${prefijo} (${item.porcentaje}%)` : ` ${prefijo}`
        },
      },
    },
  },
  scales: {
    x: {
      beginAtZero: true,
      ticks: {
        precision: 0,
        callback: (v) => (usaMonto.value ? `$${formateador.format(v)}` : formateador.format(v)),
      },
    },
    y: {
      grid: { display: false },
    },
  },
}))
</script>

<template>
  <section class="panel-torta" data-test="torta-productos">
    <header class="panel-torta__head">
      <h2><Package :size="18" aria-hidden="true" /> {{ titulo }}</h2>
      <small class="num">{{ usaMonto ? 'Total ventas' : 'Total en líneas' }}: {{ totalTexto }}</small>
    </header>

    <div v-if="total > 0" class="panel-torta__canvas">
      <Bar v-if="tipo === 'bar'" :key="`bar-${chartKey}`" :data="barChartData" :options="barChartOptions" />
      <Doughnut v-else :key="`doughnut-${chartKey}`" :data="chartData" :options="chartOptions" />
    </div>
    <p v-else class="vacio">Sin productos en facturas completadas para graficar.</p>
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
