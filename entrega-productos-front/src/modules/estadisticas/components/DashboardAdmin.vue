<script setup>
import * as vueRouter from 'vue-router'
import { computed } from 'vue'
import { Building2, FileText, ShieldAlert, TrendingUp, Trophy, Users } from '@lucide/vue'
import { formatearValor } from '../utils/formatoEstadisticas'
import TarjetasIndicadores from './TarjetasIndicadores.vue'
import GraficoActividadMensual from './GraficoActividadMensual.vue'

const props = defineProps({
  resumen: { type: Object, required: true },
})

const router = typeof vueRouter.useRouter === 'function' ? vueRouter.useRouter() : null

function irAEmpresas() {
  if (router) router.push({ name: 'empresas' })
}

/** Indicadores derivados del ranking: lectura rápida de la salud de la red. */
const indicadores = computed(() => {
  const ranking = props.resumen.ranking_empresas ?? []
  const totalFacturas = ranking.reduce((acc, emp) => acc + (Number(emp.facturas) || 0), 0)
  const efectividades = ranking
    .map((emp) => Number(emp.efectividad))
    .filter((n) => Number.isFinite(n))
  return {
    totalFacturas,
    promedioFacturas: ranking.length ? Math.round(totalFacturas / ranking.length) : 0,
    efectividadMedia: efectividades.length
      ? (efectividades.reduce((a, b) => a + b, 0) / efectividades.length).toFixed(1)
      : '0.0',
  }
})
</script>

<template>
  <div class="dashboard-admin" data-test="dashboard-admin">
    <div
      v-if="(resumen.gobernanza?.empresas_pendientes ?? 0) > 0"
      class="banner-gobernanza"
      data-test="banner-gobernanza"
    >
      <div class="banner-gobernanza__info">
        <ShieldAlert :size="20" aria-hidden="true" />
        <span>
          Tienes <strong>{{ resumen.gobernanza.empresas_pendientes }}</strong>
          {{ resumen.gobernanza.empresas_pendientes === 1 ? 'empresa esperando' : 'empresas esperando' }}
          revisión
        </span>
      </div>
      <button type="button" class="banner-gobernanza__btn" data-test="btn-revisar-empresas" @click="irAEmpresas">
        Revisar solicitudes →
      </button>
    </div>

    <div class="macro-grid">
      <article class="macro-card">
        <div class="macro-card__top">
          <span>Empresas Activas</span>
          <Building2 :size="18" aria-hidden="true" />
        </div>
        <strong class="num">{{ formatearValor(resumen.gobernanza?.empresas_activas ?? 0) }}</strong>
      </article>
      <article class="macro-card">
        <div class="macro-card__top">
          <span>Clientes Globales Registrados</span>
          <Users :size="18" aria-hidden="true" />
        </div>
        <strong class="num">{{ formatearValor(resumen.gobernanza?.clientes_globales ?? 0) }}</strong>
      </article>
      <article class="macro-card">
        <div class="macro-card__top">
          <span>Volumen de Facturas</span>
          <FileText :size="18" aria-hidden="true" />
        </div>
        <strong class="num">{{ formatearValor(resumen.gobernanza?.volumen_facturas ?? 0) }}</strong>
      </article>
    </div>

    <TarjetasIndicadores :kpis="resumen.kpis ?? []" />

    <div class="split-60-40">
      <section class="panel">
        <h2><Trophy :size="18" aria-hidden="true" /> Leaderboard de Empresas</h2>
        <div v-if="resumen.ranking_empresas?.length" class="ranking-lista">
          <article v-for="(emp, idx) in resumen.ranking_empresas" :key="emp.id ?? idx" class="ranking-item">
            <span class="ranking-pos" :class="{ 'ranking-pos--top': idx < 3 }">#{{ idx + 1 }}</span>
            <div class="ranking-info">
              <strong>{{ emp.razon_social }}</strong>
              <small>{{ emp.bodegas }} bodegas · <span class="num">{{ emp.facturas }}</span> facturas</small>
            </div>
            <div class="ranking-efectividad">
              <div class="bar-track">
                <span class="bar-fill" :style="{ width: `${emp.efectividad ?? 0}%` }"></span>
              </div>
              <span class="num">{{ emp.efectividad ?? 0 }}%</span>
            </div>
          </article>
        </div>
        <p v-else class="vacio">Sin empresas registradas en este periodo.</p>
      </section>

      <section class="panel">
        <h2>Salud Global del Ciclo</h2>
        <div class="stacked-bar" role="img" aria-label="Distribución global del ciclo de facturas">
          <span
            class="stacked-seg stacked-seg--ok"
            :style="{ width: `${resumen.salud_ciclo?.completadas_pct ?? 0}%` }"
            :title="`Completadas: ${resumen.salud_ciclo?.completadas_pct ?? 0}%`"
          ></span>
          <span
            class="stacked-seg stacked-seg--warn"
            :style="{ width: `${resumen.salud_ciclo?.en_transito_pct ?? 0}%` }"
            :title="`En Tránsito: ${resumen.salud_ciclo?.en_transito_pct ?? 0}%`"
          ></span>
          <span
            class="stacked-seg stacked-seg--err"
            :style="{ width: `${resumen.salud_ciclo?.rechazadas_pct ?? 0}%` }"
            :title="`Rechazadas: ${resumen.salud_ciclo?.rechazadas_pct ?? 0}%`"
          ></span>
        </div>
        <ul class="leyenda">
          <li><span class="dot dot--ok"></span>Completadas <strong class="num">{{ resumen.salud_ciclo?.completadas_pct ?? 0 }}%</strong></li>
          <li><span class="dot dot--warn"></span>En Tránsito <strong class="num">{{ resumen.salud_ciclo?.en_transito_pct ?? 0 }}%</strong></li>
          <li><span class="dot dot--err"></span>Rechazadas <strong class="num">{{ resumen.salud_ciclo?.rechazadas_pct ?? 0 }}%</strong></li>
        </ul>
      </section>
    </div>

    <section v-if="resumen.ranking_empresas?.length" class="panel" data-test="indicadores-red">
      <h2><TrendingUp :size="18" aria-hidden="true" /> Indicadores de la red</h2>
      <div class="indicadores-grid">
        <article class="indicador">
          <span>Promedio de facturas por empresa</span>
          <strong class="num">{{ indicadores.promedioFacturas }}</strong>
        </article>
        <article class="indicador">
          <span>Efectividad media de la red</span>
          <strong class="num">{{ indicadores.efectividadMedia }}%</strong>
        </article>
        <article class="indicador">
          <span>Volumen del ranking</span>
          <strong class="num">{{ formatearValor(indicadores.totalFacturas) }}</strong>
        </article>
      </div>
    </section>

    <GraficoActividadMensual
      :serie="resumen.serie_temporal"
      titulo="Actividad de la red — entregas completadas vs rechazadas"
    />
  </div>
</template>

<style scoped>
.dashboard-admin {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.num {
  font-variant-numeric: tabular-nums;
}
.banner-gobernanza {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-radius: 12px;
  background: #fffbeb;
  border: 1px solid #f59e0b;
  color: #92400e;
}
.banner-gobernanza__info {
  display: flex;
  align-items: center;
  gap: 10px;
}
.banner-gobernanza__btn {
  border: 0;
  border-radius: 8px;
  padding: 8px 14px;
  background: #d97706;
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
.macro-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.macro-card,
.panel {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
}
.macro-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.macro-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #6b7280;
  font-size: 0.85rem;
}
.macro-card strong {
  font-size: 1.75rem;
  color: var(--accent, #1d4ed8);
}
.split-60-40 {
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 14px;
  align-items: stretch;
}
h2 {
  margin: 0 0 14px;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}
.ranking-lista {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ranking-item {
  display: grid;
  grid-template-columns: auto 1fr minmax(120px, 160px);
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid #f3f4f6;
  border-radius: 10px;
}
.ranking-pos {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #f3f4f6;
  color: #374151;
  font-weight: 700;
  font-size: 0.82rem;
  display: grid;
  place-items: center;
}
.ranking-pos--top {
  background: #fef3c7;
  color: #92400e;
}
.ranking-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.ranking-info small {
  color: #6b7280;
}
.ranking-efectividad {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bar-track {
  flex: 1;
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
.stacked-bar {
  display: flex;
  height: 18px;
  border-radius: 999px;
  overflow: hidden;
  background: #f3f4f6;
  margin-bottom: 16px;
}
.stacked-seg {
  height: 100%;
  transition: width 0.35s ease;
}
.stacked-seg--ok { background: #16a34a; }
.stacked-seg--warn { background: #f59e0b; }
.stacked-seg--err { background: #dc2626; }
.leyenda {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 0.9rem;
}
.leyenda li {
  display: flex;
  align-items: center;
  gap: 8px;
}
.leyenda strong {
  margin-left: auto;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.dot--ok { background: #16a34a; }
.dot--warn { background: #f59e0b; }
.dot--err { background: #dc2626; }
.vacio {
  margin: 0;
  color: #6b7280;
  font-size: 0.9rem;
}
.indicadores-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 10px;
}
.indicador {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.indicador span {
  font-size: 0.78rem;
  color: #64748b;
  font-weight: 600;
}
.indicador strong {
  font-size: 1.3rem;
  color: #111827;
}
@media (max-width: 900px) {
  .macro-grid,
  .split-60-40 {
    grid-template-columns: 1fr;
  }
}
</style>
