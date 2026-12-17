<script setup>
import { computed } from 'vue'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
} from 'chart.js'
import { Bar } from 'vue-chartjs'
import { pluginValoresBarras } from '../utils/complementosGraficos'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, pluginValoresBarras)

const props = defineProps({
  titulo: { type: String, default: '' },
  datos: { type: Array, default: () => [] },
  moneda: { type: Boolean, default: false },
})

const chartKey = computed(() =>
  (props.datos ?? []).map((d) => `${d.etiqueta}:${d.valor}`).join('|'),
)

const PALETA = ['#10b981', '#f59e0b', '#ef4444', '#2563eb', '#6366f1']

const chartData = computed(() => ({
  labels: props.datos.map((d) => d.etiqueta),
  datasets: [
    {
      label: props.titulo || 'Total',
      data: props.datos.map((d) => Math.max(0, Number(d.valor) || 0)),
      backgroundColor: props.datos.map((_, idx) => PALETA[idx % PALETA.length]),
      borderRadius: 6,
      maxBarThickness: 36,
    },
  ],
}))

const formateador = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

const chartOptions = computed(() => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  layout: { padding: { right: 64 } },
  plugins: {
    legend: { display: false },
    valoresBarras: { moneda: props.moneda },
  },
  scales: {
    x: {
      beginAtZero: true,
      ticks: {
        precision: 0,
        callback: (v) => (props.moneda ? `$${formateador.format(v)}` : formateador.format(v)),
      },
    },
  },
}))
</script>

<template>
  <section class="barras" data-test="serie-barras">
    <h2 v-if="titulo" class="barras__titulo">{{ titulo }}</h2>
    <div class="barras__canvas">
      <Bar :key="chartKey" :data="chartData" :options="chartOptions" />
    </div>
  </section>
</template>

<style scoped>
.barras {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.barras__titulo {
  margin: 0;
  font-size: 1rem;
}
.barras__canvas {
  position: relative;
  height: 220px;
}
</style>
