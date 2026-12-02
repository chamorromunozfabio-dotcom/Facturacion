<script setup>
import { computed } from 'vue'
import { Activity } from '@lucide/vue'

/**
 * Gráfica de barras CSS del `serie_temporal` del backend:
 * completadas (verde) vs rechazadas (roja) por día o mes.
 * Sin librerías de gráficos: solo divs con transición de altura.
 */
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

const maximo = computed(() =>
  Math.max(1, ...puntos.value.map((punto) => Math.max(punto.completadas, punto.rechazadas))),
)

/** "2026-11-01" → "01/11"; "2026-11" (mes) se muestra tal cual. */
function etiqueta(fecha) {
  const partes = String(fecha).split('-')
  if (partes.length < 3) return String(fecha)
  return `${partes[2]}/${partes[1]}`
}
</script>

<template>
  <section v-if="puntos.length" class="serie" data-test="serie-actividad">
    <header class="serie__head">
      <h2><Activity :size="18" aria-hidden="true" /> {{ titulo }}</h2>
      <div class="serie__leyenda">
        <span><i class="dot dot--ok"></i>Completadas</span>
        <span><i class="dot dot--err"></i>Rechazadas</span>
      </div>
    </header>

    <div class="serie__scroll">
      <div class="serie__grafico" role="img" :aria-label="titulo">
        <div v-for="punto in puntos" :key="punto.fecha" class="serie__grupo">
          <div class="serie__barras">
            <span
              class="bar bar--ok"
              :style="{ height: `${(punto.completadas / maximo) * 100}%` }"
              :title="`${punto.fecha}: ${punto.completadas} completadas`"
            ></span>
            <span
              class="bar bar--err"
              :style="{ height: `${(punto.rechazadas / maximo) * 100}%` }"
              :title="`${punto.fecha}: ${punto.rechazadas} rechazadas`"
            ></span>
          </div>
          <small class="num serie__fecha">{{ etiqueta(punto.fecha) }}</small>
        </div>
      </div>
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
  flex-wrap: wrap;
  margin-bottom: 14px;
}
h2 {
  margin: 0;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}
.serie__leyenda {
  display: flex;
  gap: 14px;
  font-size: 0.8rem;
  color: #4b5563;
}
.serie__leyenda span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}
.dot--ok { background: #16a34a; }
.dot--err { background: #dc2626; }
.serie__scroll {
  overflow-x: auto;
  padding-bottom: 4px;
}
.serie__grafico {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  min-width: max-content;
}
.serie__grupo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex: 0 0 44px;
}
.serie__barras {
  display: flex;
  align-items: flex-end;
  gap: 3px;
  height: 140px;
}
.bar {
  width: 15px;
  border-radius: 4px 4px 0 0;
  transition: height 0.35s ease;
  box-shadow: 0 -2px 6px rgb(0 0 0 / 8%);
}
.bar--ok { background: linear-gradient(180deg, #22c55e, #15803d); }
.bar--err { background: linear-gradient(180deg, #f87171, #b91c1c); }
.serie__fecha {
  font-size: 0.7rem;
  color: #6b7280;
  white-space: nowrap;
}
.num { font-variant-numeric: tabular-nums; }
</style>
