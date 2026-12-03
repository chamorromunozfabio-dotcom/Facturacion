<script setup>
import * as vueRouter from 'vue-router'
import { computed } from 'vue'
import { AlertOctagon, CheckCircle2, Clock, PackageCheck } from '@lucide/vue'
import TarjetasIndicadores from './TarjetasIndicadores.vue'
import GraficoActividadMensual from './GraficoActividadMensual.vue'
import GraficoTortaEstados from './GraficoTortaEstados.vue'

const props = defineProps({
  resumen: { type: Object, required: true },
})

const router = typeof vueRouter.useRouter === 'function' ? vueRouter.useRouter() : null

function irAFacturasEstado(estado) {
  if (router) router.push({ name: 'facturas', query: { estado } })
}

// numero_factura se repite entre empresas: abrimos con factura_id.
function abrirFactura(facturaId) {
  if (!facturaId) return
  if (router) router.push({ name: 'facturas', query: { id: facturaId } })
}

/** Entregas cerradas por día del periodo: el ritmo del turno. */
const ritmoDiario = computed(() => {
  const completadas = Number(props.resumen.meta_turno?.completadas ?? 0) || 0
  const inicio = props.resumen.periodo?.fecha_inicio
  const fin = props.resumen.periodo?.fecha_fin
  if (!inicio || !fin) return null
  const dias = Math.max(1, Math.round((new Date(fin) - new Date(inicio)) / 86400000) + 1)
  return (completadas / dias).toFixed(1)
})
</script>

<template>
  <div class="dashboard-bodeguero" data-test="dashboard-bodeguero">
    <section class="panel meta-turno">
      <div class="meta-turno__head">
        <h2>
          Progreso del periodo:
          <span class="num">{{ resumen.meta_turno?.completadas ?? 0 }}</span> de
          <span class="num">{{ resumen.meta_turno?.total_asignadas ?? 0 }}</span> entregas cerradas
        </h2>
        <strong class="num meta-turno__pct">{{ resumen.meta_turno?.porcentaje ?? 0 }}%</strong>
      </div>
      <div class="meta-track">
        <span class="meta-fill" :style="{ width: `${resumen.meta_turno?.porcentaje ?? 0}%` }"></span>
      </div>
      <small v-if="ritmoDiario" class="meta-turno__ritmo">
        Ritmo del periodo: ≈ <strong class="num">{{ ritmoDiario }}</strong> entregas cerradas por día.
      </small>
    </section>

    <TarjetasIndicadores :kpis="resumen.kpis ?? []" />

    <div class="cola-grid">
      <article class="cola-card cola-card--despacho">
        <div class="cola-card__head">
          <span>Listas para Despachar</span>
          <PackageCheck :size="18" aria-hidden="true" />
        </div>
        <strong class="cola-num num">{{ resumen.cola_operativa?.por_despachar ?? 0 }}</strong>
        <button
          type="button"
          class="cola-btn"
          data-test="btn-ir-entregar"
          @click="irAFacturasEstado('emitida')"
        >
          Ir a entregar →
        </button>
      </article>

      <article class="cola-card cola-card--firma">
        <div class="cola-card__head">
          <span>Pendientes de firma</span>
          <Clock :size="18" aria-hidden="true" />
        </div>
        <strong class="cola-num num">{{ resumen.cola_operativa?.esperando_firma ?? 0 }}</strong>
        <small>Pendientes de firma y confirmación de recepción por parte del cliente.</small>
      </article>

      <article class="cola-card cola-card--rechazo">
        <div class="cola-card__head">
          <span>Rechazadas en mi Bodega</span>
          <AlertOctagon :size="18" aria-hidden="true" />
        </div>
        <strong class="cola-num num">{{ resumen.cola_operativa?.rechazadas ?? 0 }}</strong>
        <small>Requieren revisión y seguimiento.</small>
      </article>
    </div>

    <GraficoTortaEstados
      :estados="resumen.estados_facturas"
      titulo="Facturas por estado"
    />

    <section class="panel">
      <h2><AlertOctagon :size="18" aria-hidden="true" /> Bandeja de Incidencias</h2>
      <div v-if="resumen.incidencias_recientes?.length" class="incidencias-lista">
        <article
          v-for="(inc, idx) in resumen.incidencias_recientes"
          :key="inc.factura_id ?? idx"
          class="incidencia-card"
        >
          <div class="incidencia-card__top">
            <strong>{{ inc.numero_factura }}</strong>
            <span>{{ inc.cliente }}</span>
            <small>{{ inc.fecha }}</small>
            <button
              v-if="inc.factura_id"
              type="button"
              class="incidencia-card__ver"
              data-test="incidencia-ver-factura"
              @click="abrirFactura(inc.factura_id)"
            >
              Ver factura →
            </button>
          </div>
          <p class="incidencia-card__motivo">{{ inc.motivo_rechazo }}</p>
        </article>
      </div>
      <div v-else class="empty-ok" data-test="empty-incidencias">
        <CheckCircle2 :size="18" aria-hidden="true" />
        <span>Sin rechazos registrados en este periodo</span>
      </div>
    </section>

    <GraficoActividadMensual
      :serie="resumen.serie_temporal"
      titulo="Despachos del periodo — completados vs rechazados"
    />
  </div>
</template>

<style scoped>
.dashboard-bodeguero {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.num { font-variant-numeric: tabular-nums; }
.panel,
.cola-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
}
.meta-turno__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
h2 {
  margin: 0;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}
.meta-turno__pct {
  font-size: 1.25rem;
  color: var(--accent, #2563eb);
}
.meta-track {
  height: 14px;
  border-radius: 999px;
  background: #e5e7eb;
  overflow: hidden;
}
.meta-turno__ritmo {
  margin-top: 8px;
  color: #6b7280;
  font-size: 0.82rem;
}
.meta-turno__ritmo strong { color: #374151; }
.meta-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--accent, #2563eb);
  transition: width 0.35s ease;
}
.cola-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.cola-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.cola-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #4b5563;
  font-size: 0.88rem;
  font-weight: 600;
}
.cola-num {
  font-size: 2.2rem;
  line-height: 1;
  color: var(--accent, #1d4ed8);
}
.cola-card--rechazo .cola-num { color: #dc2626; }
.cola-card small { color: #6b7280; }
.cola-btn {
  align-self: flex-start;
  border: 0;
  border-radius: 8px;
  padding: 8px 14px;
  background: var(--accent, #2563eb);
  color: #fff;
  font-weight: 600;
  cursor: pointer;
}
.incidencias-lista {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.incidencia-card {
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 10px;
  padding: 12px;
}
.incidencia-card__top {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  color: #991b1b;
  margin-bottom: 6px;
}
.incidencia-card__top small { margin-left: auto; color: #7f1d1d; }
.incidencia-card__ver {
  border: 1px solid #fca5a5;
  background: #fff;
  color: #b91c1c;
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}
.incidencia-card__motivo { margin: 0; color: #7f1d1d; font-size: 0.9rem; }
.empty-ok {
  margin-top: 12px;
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
@media (max-width: 768px) {
  .cola-grid { grid-template-columns: 1fr; }
}
</style>
