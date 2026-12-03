<script setup>
import * as vueRouter from 'vue-router'
import { computed } from 'vue'
import { AlertOctagon, CheckCircle2, Trophy, TrendingUp, Warehouse } from '@lucide/vue'
import TarjetasIndicadores from './TarjetasIndicadores.vue'
import GraficoActividadMensual from './GraficoActividadMensual.vue'

const props = defineProps({
  resumen: { type: Object, required: true },
})

const router = typeof vueRouter.useRouter === 'function' ? vueRouter.useRouter() : null

function verRechazadas() {
  if (router) router.push({ name: 'facturas', query: { estado: 'rechazada' } })
}

/** Consolidado de la operación: totales y conformidad derivados de las sucursales. */
const consolidado = computed(() => {
  const sucursales = props.resumen.sucursales ?? []
  const completadas = sucursales.reduce((acc, suc) => acc + (Number(suc.completadas) || 0), 0)
  const rechazadas = sucursales.reduce((acc, suc) => acc + (Number(suc.rechazadas) || 0), 0)
  const total = completadas + rechazadas
  return {
    completadas,
    rechazadas,
    conformidad: total ? ((completadas / total) * 100).toFixed(1) : '0.0',
  }
})

/** La sucursal con más entregas cerradas, para destacarla en el panel. */
const sucursalDestacada = computed(() => {
  const sucursales = props.resumen.sucursales ?? []
  if (!sucursales.length) return null
  return sucursales.reduce((mejor, suc) =>
    (Number(suc.completadas) || 0) > (Number(mejor.completadas) || 0) ? suc : mejor,
  )
})
</script>

<template>
  <div class="dashboard-empresa" data-test="dashboard-empresa">
    <TarjetasIndicadores :kpis="resumen.kpis ?? []" />

    <section>
      <h2><Warehouse :size="18" aria-hidden="true" /> Matriz de Sucursales</h2>
      <div v-if="resumen.sucursales?.length" class="sucursales-grid">
        <article v-for="suc in resumen.sucursales" :key="suc.id ?? suc.nombre" class="sucursal-card">
          <header class="sucursal-card__head">
            <strong>{{ suc.nombre }}</strong>
            <span class="num">{{ suc.efectividad ?? 0 }}%</span>
          </header>
          <small class="sucursal-card__bodeguero">Responsable: {{ suc.bodeguero || 'Sin asignar' }}</small>
          <div class="sucursal-stats">
            <span>Emitidas: <strong class="num">{{ suc.emitidas }}</strong></span>
            <span>Completadas: <strong class="num">{{ suc.completadas }}</strong></span>
            <span>Rechazadas: <strong class="num text-err">{{ suc.rechazadas }}</strong></span>
          </div>
          <div class="bar-track">
            <span class="bar-fill" :style="{ width: `${suc.efectividad ?? 0}%` }"></span>
          </div>
        </article>
      </div>
      <p v-else class="vacio">No hay sucursales con actividad en este periodo.</p>
    </section>

    <div v-if="resumen.sucursales?.length" class="consolidado-grid" data-test="consolidado-empresa">
      <article class="mini-card mini-card--destacada">
        <header class="mini-card__head">
          <span class="mini-card__titulo">Sucursal destacada</span>
          <Trophy :size="16" aria-hidden="true" />
        </header>
        <strong>{{ sucursalDestacada?.nombre }}</strong>
        <small>
          {{ sucursalDestacada?.bodeguero || 'Sin asignar' }} ·
          <span class="num">{{ sucursalDestacada?.completadas ?? 0 }} entregas</span> ·
          <span class="num">{{ sucursalDestacada?.efectividad ?? 0 }}%</span>
        </small>
      </article>
      <article class="mini-card">
        <header class="mini-card__head">
          <span class="mini-card__titulo">Entregas completadas</span>
          <CheckCircle2 :size="16" aria-hidden="true" />
        </header>
        <strong class="num">{{ consolidado.completadas }}</strong>
        <small>En todas tus bodegas este periodo.</small>
      </article>
      <article class="mini-card">
        <header class="mini-card__head">
          <span class="mini-card__titulo">Tasa de conformidad</span>
          <TrendingUp :size="16" aria-hidden="true" />
        </header>
        <strong class="num">{{ consolidado.conformidad }}%</strong>
        <small>{{ consolidado.rechazadas }} rechazadas sobre el total cerrado.</small>
      </article>
    </div>

    <div class="split-50-50">
      <section class="panel">
        <header class="panel__head">
          <h2><AlertOctagon :size="18" aria-hidden="true" /> Motivos de Rechazo Frecuentes</h2>
          <button
            v-if="resumen.motivos_rechazo?.length"
            type="button"
            class="btn-link"
            data-test="btn-ver-rechazadas"
            @click="verRechazadas"
          >
            Ver facturas →
          </button>
        </header>
        <div v-if="resumen.motivos_rechazo?.length" class="motivos-lista">
          <div v-for="(item, idx) in resumen.motivos_rechazo" :key="idx" class="motivo-item">
            <div class="motivo-item__row">
              <span>{{ item.motivo }}</span>
              <strong class="num">{{ item.cantidad }} ({{ item.porcentaje }}%)</strong>
            </div>
            <div class="bar-track">
              <span class="bar-fill bar-fill--err" :style="{ width: `${item.porcentaje ?? 0}%` }"></span>
            </div>
          </div>
        </div>
        <div v-else class="empty-ok" data-test="empty-rechazos">
          <CheckCircle2 :size="18" aria-hidden="true" />
          <span>Sin rechazos registrados en este periodo</span>
        </div>
      </section>

      <section class="panel">
        <h2><Trophy :size="18" aria-hidden="true" /> Ranking de Bodegueros</h2>
        <div v-if="resumen.ranking_bodegueros?.length" class="bodegueros-lista">
          <article v-for="b in resumen.ranking_bodegueros" :key="b.id ?? b.nombre" class="bodeguero-card">
            <div>
              <strong>{{ b.nombre }}</strong>
              <small>{{ b.bodega || 'Sin bodega asignada' }}</small>
            </div>
            <div class="bodeguero-card__metricas">
              <span class="num">{{ b.completadas }} entregas</span>
              <strong class="num">{{ b.efectividad }}%</strong>
            </div>
          </article>
        </div>
        <p v-else class="vacio">Sin entregas cerradas por bodeguero en este periodo.</p>
      </section>
    </div>

    <section v-if="resumen.por_tipo?.length" class="panel">
      <h2>Distribución por Tipo de Producto</h2>
      <div class="tipos-pills">
        <span v-for="tipo in resumen.por_tipo" :key="tipo.nombre" class="tipo-pill">
          {{ tipo.nombre }} · <strong class="num">{{ tipo.porcentaje }}%</strong>
        </span>
      </div>
    </section>

    <GraficoActividadMensual
      :serie="resumen.serie_temporal"
      titulo="Ritmo de entregas vs rechazos en tus bodegas"
    />
  </div>
</template>

<style scoped>
.dashboard-empresa {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.num { font-variant-numeric: tabular-nums; }
h2 {
  margin: 0 0 12px;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}
.sucursales-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 14px;
}
.sucursal-card,
.panel {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
}
.sucursal-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sucursal-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 1rem;
}
.sucursal-card__bodeguero { color: #6b7280; }
.sucursal-stats {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.84rem;
  color: #374151;
}
.text-err { color: #b91c1c; }
.split-50-50 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.panel__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.panel__head h2 { margin: 0; }
.btn-link {
  border: 0;
  background: transparent;
  color: var(--accent, #2563eb);
  font-weight: 600;
  cursor: pointer;
}
.motivos-lista,
.bodegueros-lista {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.motivo-item__row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.88rem;
  margin-bottom: 4px;
}
.bar-track {
  height: 8px;
  border-radius: 999px;
  background: #e5e7eb;
  overflow: hidden;
}
.bar-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--accent, #2563eb);
  transition: width 0.35s ease;
}
.bar-fill--err { background: #dc2626; }
.bodeguero-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  border: 1px solid #f3f4f6;
  border-radius: 10px;
}
.bodeguero-card small { display: block; color: #6b7280; }
.bodeguero-card__metricas {
  text-align: right;
  display: flex;
  flex-direction: column;
  font-size: 0.85rem;
}
.tipos-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tipo-pill {
  background: #f3f4f6;
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 0.85rem;
}
.empty-ok {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #166534;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 10px;
  padding: 12px;
  font-weight: 600;
}
.vacio { margin: 0; color: #6b7280; font-size: 0.9rem; }
.consolidado-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 10px;
}
.mini-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mini-card--destacada {
  border-color: #fde68a;
  background: linear-gradient(120deg, #fffbeb, #fff);
}
.mini-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #6b7280;
}
.mini-card__titulo {
  font-size: 0.78rem;
  font-weight: 600;
  color: #6b7280;
}
.mini-card strong {
  font-size: 1.25rem;
  color: #111827;
}
.mini-card--destacada strong { color: #92400e; }
.mini-card small { color: #6b7280; font-size: 0.78rem; }
@media (max-width: 900px) {
  .split-50-50 { grid-template-columns: 1fr; }
}
</style>
