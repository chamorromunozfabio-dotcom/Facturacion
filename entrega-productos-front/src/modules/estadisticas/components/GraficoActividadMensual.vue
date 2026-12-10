<script setup>
import { computed } from 'vue'
import { Activity } from '@lucide/vue'
import {
  Chart as ChartJS,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Doughnut } from 'vue-chartjs'

ChartJS.register(ArcElement, Title, Tooltip, Legend)

const props = defineProps({
  serie: { type: Array, default: () => [] },
  titulo: { type: String, default: 'Actividad mensual' },
})

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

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
      completadas: 0,
      rechazadas: 0,
    }
    actual.completadas += Math.max(0, Number(punto?.completadas ?? 0) || 0)
    actual.rechazadas += Math.max(0, Number(punto?.rechazadas ?? 0) || 0)
    mapa.set(clave, actual)
  }
  return [...mapa.values()].sort((a, b) => a.clave.localeCompare(b.clave))
})

const totales = computed(() =>
  meses.value.reduce(
    (acc, m) => ({
      completadas: acc.completadas + m.completadas,
      rechazadas: acc.rechazadas + m.rechazadas,
    }),
    { completadas: 0, rechazadas: 0 },
  ),
)

const totalGeneral = computed(() => totales.value.completadas + totales.value.rechazadas)

const chartKey = computed(
  () => `${totales.value.completadas}:${totales.value.rechazadas}:${meses.value.length}`,
)

const chartData = computed(() => ({
  labels: ['Completadas', 'Rechazadas'],
  datasets: [
    {
      data: [totales.value.completadas, totales.value.rechazadas],
      backgroundColor: ['#10b981', '#ef4444'],
      borderWidth: 0,
      hoverOffset: 4,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '70%',
  plugins: {
    legend: { position: 'bottom' },
  },
}
</script>

<template>
  <section v-if="meses.length" class="serie" data-test="serie-actividad">
    <header class="serie__head">
      <h2><Activity :size="18" aria-hidden="true" /> {{ titulo }}</h2>
    </header>

    <div class="serie__grid">
      <div class="serie__canvas" role="img" :aria-label="titulo">
        <Doughnut :key="chartKey" :data="chartData" :options="chartOptions" />
        <div class="serie__centro">
          <strong>{{ totalGeneral }}</strong>
          <span>Total</span>
        </div>
      </div>

      <ul class="serie__meses">
        <li v-for="mes in meses" :key="mes.clave" class="serie__mes">
          <span class="serie__mes-nombre">{{ mes.etiqueta }}</span>
          <span class="serie__mes-valores">
            <strong class="ok">{{ mes.completadas }}</strong> comp.
            ·
            <strong class="err">{{ mes.rechazadas }}</strong> rech.
          </span>
        </li>
      </ul>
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
.serie__grid {
  display: grid;
  grid-template-columns: minmax(200px, 260px) 1fr;
  gap: 20px;
  align-items: center;
}
.serie__canvas {
  position: relative;
  height: 230px;
}
.serie__centro {
  position: absolute;
  inset: 0 0 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}
.serie__centro strong {
  font-size: 1.5rem;
  line-height: 1.1;
  color: #111827;
}
.serie__centro span {
  font-size: 0.78rem;
  color: #6b7280;
}
.serie__meses {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 8px;
}
.serie__mes {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #f9fafb;
  font-size: 0.85rem;
}
.serie__mes-nombre { font-weight: 600; color: #374151; }
.serie__mes-valores { color: #6b7280; }
.ok { color: #059669; }
.err { color: #dc2626; }
@media (max-width: 640px) {
  .serie__grid { grid-template-columns: 1fr; }
}
</style>
