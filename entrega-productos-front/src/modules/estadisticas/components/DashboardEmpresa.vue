<script setup>
import { computed } from 'vue'
import { Trophy, Warehouse } from '@lucide/vue'
import TarjetasIndicadores from './TarjetasIndicadores.vue'
import GraficoActividadMensual from './GraficoActividadMensual.vue'
import GraficoTortaEstados from './GraficoTortaEstados.vue'

const props = defineProps({
  resumen: { type: Object, required: true },
})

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
      <h2><Warehouse :size="18" aria-hidden="true" /> Rendimiento por bodega</h2>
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
      <p v-else class="vacio">No hay bodegas con actividad en este periodo.</p>
    </section>

    <div v-if="sucursalDestacada" class="destacada-banner" data-test="consolidado-empresa">
      <Trophy :size="18" aria-hidden="true" />
      <span>
        Bodega destacada: <strong>{{ sucursalDestacada.nombre }}</strong>
        ({{ sucursalDestacada.bodeguero || 'Sin asignar' }} · {{ sucursalDestacada.completadas ?? 0 }} completadas ·
        {{ sucursalDestacada.efectividad ?? 0 }}%)
      </span>
    </div>

    <div class="split-50-50">
      <GraficoTortaEstados
        :estados="resumen.estados_facturas"
        titulo="Facturas por estado"
      />

      <section class="panel">
        <h2><Trophy :size="18" aria-hidden="true" /> Ranking de bodegueros</h2>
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
      <h2>Distribución por producto</h2>
      <div class="tipos-pills">
        <span v-for="tipo in resumen.por_tipo" :key="tipo.nombre" class="tipo-pill">
          {{ tipo.nombre }} · <strong class="num">{{ tipo.porcentaje }}%</strong>
        </span>
      </div>
    </section>

    <GraficoActividadMensual
      :serie="resumen.serie_temporal"
      titulo="Entregas completadas vs rechazadas"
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
  gap: 8px;
}
.sucursal-card__bodeguero {
  color: #6b7280;
  font-size: 0.8rem;
}
.sucursal-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 0.82rem;
  color: #374151;
}
.text-err { color: #b91c1c; }
.bar-track {
  height: 8px;
  background: #f3f4f6;
  border-radius: 999px;
  overflow: hidden;
}
.bar-fill {
  display: block;
  height: 100%;
  background: #0d9488;
  border-radius: 999px;
}
.destacada-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  color: #92400e;
  font-size: 0.9rem;
}
.split-50-50 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.bodegueros-lista {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.bodeguero-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f9fafb;
}
.bodeguero-card small {
  display: block;
  color: #6b7280;
  font-size: 0.78rem;
}
.bodeguero-card__metricas {
  display: flex;
  gap: 10px;
  align-items: center;
  font-size: 0.85rem;
}
.tipos-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tipo-pill {
  background: #f0fdfa;
  color: #0f766e;
  border: 1px solid #ccfbf1;
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 0.85rem;
}
.vacio {
  margin: 0;
  color: #6b7280;
  font-size: 0.9rem;
}
@media (max-width: 780px) {
  .split-50-50 {
    grid-template-columns: 1fr;
  }
}
</style>
