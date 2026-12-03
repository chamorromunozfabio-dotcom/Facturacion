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

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

const props = defineProps({
  titulo: { type: String, default: '' },
  datos: { type: Array, default: () => [] },
})

const porMes = computed(() => /^\d{4}-\d{2}$/.test(String(props.datos[0]?.etiqueta ?? '')))

function etiquetaCorta(etiqueta) {
  const texto = String(etiqueta ?? '')
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto.slice(8, 10)
  if (/^\d{4}-\d{2}$/.test(texto)) return texto.slice(5, 7)
  return texto
}

const chartData = computed(() => ({
  labels: props.datos.map((d) => etiquetaCorta(d.etiqueta)),
  datasets: [
    {
      label: props.titulo || 'Cantidad',
      data: props.datos.map((d) => Math.max(0, Number(d.valor) || 0)),
      backgroundColor: '#2563eb',
      borderRadius: 6,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
}
</script>

<template>
  <section class="serie-tiempo" data-test="serie-linea">
    <h2 v-if="titulo" class="serie-tiempo__titulo">{{ titulo }}</h2>
    <div class="serie-tiempo__canvas">
      <Bar :data="chartData" :options="chartOptions" />
    </div>
    <p class="serie-tiempo__ayuda">
      Cada columna es un {{ porMes ? 'mes' : 'día' }} del periodo seleccionado.
    </p>
  </section>
</template>

<style scoped>
.serie-tiempo {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.serie-tiempo__titulo {
  margin: 0;
  font-size: 1rem;
}
.serie-tiempo__canvas {
  position: relative;
  height: 220px;
}
.serie-tiempo__ayuda {
  margin: 0;
  font-size: 0.78rem;
  color: #6b7280;
}
</style>
