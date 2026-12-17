<script setup>
import { computed } from 'vue'
import { Activity } from '@lucide/vue'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'vue-chartjs'
import { pluginValoresBarras } from '../utils/complementosGraficos'

ChartJS.register(BarElement, CategoryScale, LinearScale, Title, Tooltip, Legend, pluginValoresBarras)

const props = defineProps({
  serie: { type: Array, default: () => [] },
  titulo: { type: String, default: 'Facturas por mes y estado' },
})

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

const ESTADOS = [
  { clave: 'pendiente', etiqueta: 'Pendiente', color: '#f59e0b' },
  { clave: 'completadas', etiqueta: 'Completada', color: '#10b981' },
  { clave: 'rechazadas', etiqueta: 'Rechazada', color: '#ef4444' },
]

function claveMes(fecha) {
  const partes = String(fecha ?? '').split('-')
  if (partes.length < 2) return String(fecha ?? '')
  return `${partes[0]}-${partes[1]}`
}

function etiquetaMes(clave) {
  const [anio, mes] = String(clave).split('-')
  const idx = Number(mes) - 1
  if (idx >= 0 && idx < 12 && anio) return `${MESES[idx]} ${anio}`
  return clave
}

const meses = computed(() => {
  const mapa = new Map()
  for (const punto of props.serie ?? []) {
    if (!punto?.fecha) continue
    const clave = claveMes(punto.fecha)
    const actual = mapa.get(clave) ?? {
      clave,
      etiqueta: etiquetaMes(clave),
      pendiente: 0,
      completadas: 0,
      rechazadas: 0,
    }
    actual.pendiente +=
      Math.max(0, Number(punto?.pendiente ?? punto?.entregada ?? 0) || 0) +
      Math.max(0, Number(punto?.emitida ?? 0) || 0)
    actual.completadas +=
      Math.max(0, Number(punto?.completadas ?? punto?.completada ?? punto?.recibida ?? 0) || 0) +
      Math.max(0, Number(punto?.firmada ?? 0) || 0)
    actual.rechazadas += Math.max(0, Number(punto?.rechazadas ?? 0) || 0)
    mapa.set(clave, actual)
  }
  return [...mapa.values()].sort((a, b) => a.clave.localeCompare(b.clave))
})

const totalGeneral = computed(() =>
  meses.value.reduce((acc, m) => acc + m.pendiente + m.completadas + m.rechazadas, 0),
)

const chartKey = computed(() =>
  meses.value.map((m) => `${m.clave}:${m.pendiente}-${m.completadas}-${m.rechazadas}`).join('|'),
)

const chartData = computed(() => ({
  labels: meses.value.map((m) => m.etiqueta),
  datasets: ESTADOS.map((estado) => ({
    label: estado.etiqueta,
    data: meses.value.map((m) => m[estado.clave]),
    backgroundColor: estado.color,
    borderRadius: 6,
    barPercentage: 0.72,
    categoryPercentage: 0.45,
    maxBarThickness: 36,
  })),
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  layout: { padding: { top: 20 } },
  interaction: {
    mode: 'index',
    intersect: false,
  },
  plugins: {
    legend: {
      display: true,
      position: 'bottom',
      labels: { boxWidth: 12, padding: 14 },
    },
    valoresBarras: { moneda: false },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: { precision: 0 },
    },
    x: {
      grid: { display: false },
    },
  },
}
</script>

<template>
  <section v-if="meses.length" class="serie" data-test="serie-actividad">
    <header class="serie__head">
      <h2><Activity :size="18" aria-hidden="true" /> {{ titulo }}</h2>
      <span class="serie__total">Total: <strong>{{ totalGeneral }}</strong></span>
    </header>

    <div class="serie__canvas" role="img" :aria-label="titulo">
      <Bar :key="chartKey" :data="chartData" :options="chartOptions" />
    </div>
  </section>
</template>

<style scoped>
.serie {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
}
.serie__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}
h2 {
  margin: 0;
  font-size: 1rem;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.serie__total {
  font-size: 0.88rem;
  color: #4b5563;
}
.serie__total strong {
  color: #111827;
}
.serie__canvas {
  position: relative;
  height: 290px;
}
</style>
