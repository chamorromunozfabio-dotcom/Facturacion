<script setup>
import { computed } from 'vue'
import { Activity } from '@lucide/vue'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'vue-chartjs'
import { pluginValoresBarras } from '../utils/chartPlugins'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, pluginValoresBarras)

const props = defineProps({
  serie: { type: Array, default: () => [] },
  titulo: { type: String, default: 'Actividad del periodo' },
})

const puntos = computed(() =>
  (props.serie ?? [])
    .map((punto) => ({
      fecha: punto?.fecha ?? '',
      completadas: Math.max(0, Number(punto?.completadas ?? 0) || 0),
      rechazadas: Math.max(0, Number(punto?.rechazadas ?? 0) || 0),
    }))
    .filter((punto) => punto.fecha),
)

function etiqueta(fecha) {
  const partes = String(fecha).split('-')
  if (partes.length < 3) return String(fecha)
  return `${partes[2]}/${partes[1]}`
}

const chartKey = computed(() =>
  puntos.value.map((p) => `${p.fecha}:${p.completadas}:${p.rechazadas}`).join('|'),
)

const chartData = computed(() => ({
  labels: puntos.value.map((p) => etiqueta(p.fecha)),
  datasets: [
    {
      label: 'Completadas',
      data: puntos.value.map((p) => p.completadas),
      backgroundColor: '#10b981',
      borderRadius: 6,
    },
    {
      label: 'Rechazadas',
      data: puntos.value.map((p) => p.rechazadas),
      backgroundColor: '#ef4444',
      borderRadius: 6,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'top' },
  },
  scales: {
    y: { beginAtZero: true, ticks: { precision: 0 } },
  },
}
</script>

<template>
  <section v-if="puntos.length" class="serie" data-test="serie-actividad">
    <header class="serie__head">
      <h2><Activity :size="18" aria-hidden="true" /> {{ titulo }}</h2>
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
  display: flex;
  align-items: center;
  gap: 8px;
}
.serie__canvas {
  position: relative;
  height: 230px;
}
</style>
