<script setup>
import { computed } from 'vue'
import { Building2, FileText, Package, Trophy, Users, Warehouse } from '@lucide/vue'
import GraficoActividadMensual from './GraficoActividadMensual.vue'
import GraficoProductosBodega from './GraficoProductosBodega.vue'

const props = defineProps({
  resumen: { type: Object, required: true },
})

const totalBodegas = computed(() => props.resumen.sucursales?.length ?? 0)
const totalBodegueros = computed(() => props.resumen.ranking_bodegueros?.length ?? 0)
const bodegasTotales = computed(() => Number(props.resumen.resumen_bodegas?.totales ?? totalBodegas.value))
const bodegasActivas = computed(() => Number(props.resumen.resumen_bodegas?.activas ?? totalBodegas.value))
const bodegasInactivas = computed(() => Math.max(0, bodegasTotales.value - bodegasActivas.value))
const bodeguerosTotales = computed(() =>
  Number(props.resumen.resumen_bodegueros?.totales ?? totalBodegueros.value),
)
const bodeguerosActivos = computed(() =>
  Number(props.resumen.resumen_bodegueros?.activos ?? totalBodegueros.value),
)
const bodeguerosInactivos = computed(() => Math.max(0, bodeguerosTotales.value - bodeguerosActivos.value))
const totalCompletadas = computed(() => {
  const e = props.resumen.estados_facturas ?? {}
  return Number(e.recibida ?? 0) + Number(e.firmada ?? 0) + Number(e.completada ?? 0)
})
const totalFacturas = computed(() => {
  const e = props.resumen.estados_facturas ?? {}
  return (
    Number(e.emitida ?? 0) +
    Number(e.pendiente ?? 0) +
    Number(e.firmada ?? 0) +
    Number(e.recibida ?? 0) +
    Number(e.completada ?? 0) +
    Number(e.rechazada ?? 0)
  )
})

const sucursalDestacada = computed(() => {
  const sucursales = props.resumen.sucursales ?? []
  if (!sucursales.length) return null
  return sucursales.reduce((mejor, suc) =>
    (Number(suc.completadas) || 0) > (Number(mejor.completadas) || 0) ? suc : mejor,
  )
})

const formateadorMonto = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const formatearMonto = (valor) => formateadorMonto.format(Number(valor) || 0)

function pendientesDeSucursal(suc) {
  if (suc?.pendientes != null) return Number(suc.pendientes) || 0
  return Math.max(0, (Number(suc?.emitidas) || 0) - (Number(suc?.completadas) || 0) - (Number(suc?.rechazadas) || 0))
}

const rankingBodeguerosOrdenado = computed(() =>
  [...(props.resumen.ranking_bodegueros ?? [])].sort(
    (a, b) =>
      ((Number(b.total_facturado ?? b.facturado) || 0) - (Number(a.total_facturado ?? a.facturado) || 0)) ||
      ((Number(b.completadas) || 0) - (Number(a.completadas) || 0)),
  ),
)
</script>

<template>
  <div class="dashboard-empresa" data-test="dashboard-empresa">
    <section class="empresa-resumen-cards" data-test="empresa-resumen-cards">
      <article class="emp-card">
        <div class="emp-card__top"><span>Bodegas</span><Warehouse :size="17" aria-hidden="true" /></div>
        <strong class="num">{{ bodegasTotales }}</strong>
        <small data-test="empresa-bodegas-activas">Activas: {{ bodegasActivas }} · Inactivas: {{ bodegasInactivas }}</small>
      </article>
      <article class="emp-card">
        <div class="emp-card__top"><span>Bodegueros</span><Users :size="17" aria-hidden="true" /></div>
        <strong class="num">{{ bodeguerosTotales }}</strong>
        <small data-test="empresa-bodegueros-activos">Activos: {{ bodeguerosActivos }} · Inactivos: {{ bodeguerosInactivos }}</small>
      </article>
      <article class="emp-card">
        <div class="emp-card__top"><span>Entregas completadas</span><Package :size="17" aria-hidden="true" /></div>
        <strong class="num">{{ totalCompletadas }}</strong>
        <small>Facturas en estado completada</small>
      </article>
      <article class="emp-card">
        <div class="emp-card__top"><span>Facturas</span><FileText :size="17" aria-hidden="true" /></div>
        <strong class="num">{{ totalFacturas }}</strong>
        <small>Total registradas</small>
      </article>
    </section>

    <section>
      <h2><Building2 :size="18" aria-hidden="true" /> Rendimiento por bodega</h2>
      <div v-if="resumen.sucursales?.length" class="sucursales-grid">
        <article v-for="suc in resumen.sucursales" :key="suc.id ?? suc.nombre" class="sucursal-card">
          <header class="sucursal-card__head">
            <strong>{{ suc.nombre }}</strong>
            <span class="num">{{ suc.efectividad ?? 0 }}% completadas</span>
          </header>
          <small class="sucursal-card__bodeguero">Responsable: {{ suc.bodeguero || 'Sin asignar' }}</small>
          <div class="sucursal-stats" data-test="sucursal-stats">
            <span>Completadas: <strong class="num">{{ suc.completadas ?? 0 }}</strong></span>
            <span>Pendientes: <strong class="num">{{ pendientesDeSucursal(suc) }}</strong></span>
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
      <GraficoProductosBodega
        :productos="resumen.por_tipo"
        titulo="Productos más facturados"
        tipo="bar"
      />

      <section class="panel" data-test="ranking-bodegueros">
        <h2><Trophy :size="18" aria-hidden="true" /> Ranking de bodegueros</h2>
        <div v-if="rankingBodeguerosOrdenado.length" class="bodegueros-lista">
          <article v-for="b in rankingBodeguerosOrdenado" :key="b.id ?? b.nombre" class="bodeguero-card">
            <div>
              <strong>{{ b.nombre }}</strong>
              <small>{{ b.bodega || 'Sin bodega asignada' }}</small>
            </div>
            <div class="bodeguero-card__metricas">
              <strong class="num">${{ formatearMonto(b.total_facturado ?? b.facturado ?? 0) }}</strong>
            </div>
          </article>
        </div>
        <p v-else class="vacio">Sin entregas cerradas por bodeguero en este periodo.</p>
      </section>
    </div>

    <GraficoActividadMensual
      :serie="resumen.serie_temporal"
      titulo="Facturas por mes y estado"
    />
  </div>
</template>

<style scoped>
.dashboard-empresa {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.empresa-resumen-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.emp-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.emp-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #6b7280;
  font-size: 0.85rem;
  font-weight: 600;
}
.emp-card strong {
  font-size: 1.45rem;
  color: #111827;
}
.emp-card small {
  color: #6b7280;
  font-size: 0.78rem;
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
