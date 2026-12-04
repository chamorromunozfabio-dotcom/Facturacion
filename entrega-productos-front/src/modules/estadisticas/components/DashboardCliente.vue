<script setup>
import * as vueRouter from 'vue-router'
import { Building2, CheckCircle2, PackageCheck } from '@lucide/vue'
import { etiquetaEstado } from '../../facturas/utils/formatoFacturas'
import GraficoTortaEstados from './GraficoTortaEstados.vue'

defineProps({
  resumen: { type: Object, required: true },
})

const router = typeof vueRouter.useRouter === 'function' ? vueRouter.useRouter() : null

function irAFacturas() {
  if (router) router.push({ name: 'facturas' })
}

// numero_factura se repite entre empresas: abrimos con factura_id.
function abrirFactura(facturaId) {
  if (!facturaId) return
  if (router) router.push({ name: 'facturas', query: { id: facturaId } })
}

function conformidad(prov) {
  if (prov?.conformidad != null) return Number(prov.conformidad).toFixed(1)
  const completadas = Number(prov?.completadas ?? prov?.aceptadas ?? 0)
  const rechazadas = Number(prov?.rechazadas ?? 0)
  const base = completadas + rechazadas
  if (!base) return '0.0'
  return ((completadas / base) * 100).toFixed(1)
}
</script>

<template>
  <div class="dashboard-cliente" data-test="dashboard-cliente">
    <div
      v-if="(resumen.accion_requerida?.pendientes_recibir_o_firmar ?? 0) > 0"
      class="banner-accion"
      data-test="banner-firma-cliente"
    >
      <div class="banner-accion__info">
        <PackageCheck :size="20" aria-hidden="true" />
        <span>
          Tienes <strong class="num">{{ resumen.accion_requerida.pendientes_recibir_o_firmar }}</strong>
          entregas esperando tu recepción o firma
        </span>
      </div>
      <button type="button" class="banner-accion__btn" data-test="btn-firmar-ahora" @click="irAFacturas">
        Revisar y firmar ahora →
      </button>
    </div>
    <div v-else class="empty-ok" data-test="empty-pendientes-cliente">
      <CheckCircle2 :size="18" aria-hidden="true" />
      <span>No tienes entregas pendientes por firmar</span>
    </div>

    <div class="dual-grid">
      <article class="dual-card dual-card--ok">
        <span>Entregas Recibidas Conformes</span>
        <strong class="num">{{ resumen.resumen_personal?.aceptadas ?? 0 }}</strong>
      </article>
      <article class="dual-card dual-card--err">
        <span>Entregas Rechazadas</span>
        <strong class="num">{{ resumen.resumen_personal?.rechazadas ?? 0 }}</strong>
      </article>
    </div>

    <section>
      <h2><Building2 :size="18" aria-hidden="true" /> Directorio de Empresas Proveedoras</h2>
      <div v-if="resumen.proveedores?.length" class="proveedores-grid">
        <article v-for="prov in resumen.proveedores" :key="prov.id ?? prov.razon_social" class="prov-card">
          <div class="prov-card__head">
            <strong>{{ prov.razon_social }}</strong>
            <span class="prov-badge num">{{ conformidad(prov) }}% conforme</span>
          </div>
          <small v-if="prov.nit">NIT: {{ prov.nit }}</small>
          <div class="prov-card__stats" data-test="prov-stats">
            <span>Completados: <strong class="num">{{ prov.completadas ?? prov.aceptadas ?? 0 }}</strong></span>
            <span>Rechazados: <strong class="num text-err">{{ prov.rechazadas ?? 0 }}</strong></span>
          </div>
        </article>
      </div>
      <p v-else class="vacio">Aún no tienes empresas proveedoras en este periodo.</p>
    </section>

    <GraficoTortaEstados
      :estados="resumen.estados_facturas"
      :es-cliente="true"
      titulo="Tus facturas por estado"
    />

    <section v-if="resumen.ultimos_movimientos?.length" class="panel">
      <h2>Últimos 5 Movimientos</h2>
      <ul class="movimientos-lista">
        <li v-for="(mov, idx) in resumen.ultimos_movimientos.slice(0, 5)" :key="mov.factura_id ?? idx">
          <strong>{{ mov.numero_factura }}</strong>
          <span>{{ mov.empresa }}</span>
          <span class="estado-chip">{{ etiquetaEstado(mov.estado, true) }}</span>
          <small>{{ mov.fecha }}</small>
          <button
            v-if="mov.factura_id"
            type="button"
            class="movimiento-ver"
            data-test="movimiento-ver-factura"
            @click="abrirFactura(mov.factura_id)"
          >
            Ver →
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.dashboard-cliente {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.num { font-variant-numeric: tabular-nums; }
.banner-accion {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border-radius: 12px;
  background: #eff6ff;
  border: 1px solid #93c5fd;
  color: #1e3a8a;
}
.banner-accion__info { display: flex; align-items: center; gap: 10px; }
.banner-accion__btn {
  border: 0;
  border-radius: 8px;
  padding: 8px 14px;
  background: var(--accent, #2563eb);
  color: #fff;
  font-weight: 600;
  cursor: pointer;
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
.dual-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}
.dual-card {
  border-radius: 12px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 1px solid #e5e7eb;
}
.dual-card strong { font-size: 2rem; }
.dual-card--ok { background: #f0fdf4; border-color: #bbf7d0; color: #166534; }
.dual-card--err { background: #fef2f2; border-color: #fecaca; color: #991b1b; }
h2 {
  margin: 0 0 12px;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}
.proveedores-grid {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(2, minmax(0, auto));
  grid-auto-columns: minmax(245px, 285px);
  gap: 14px;
  max-width: 100%;
  overflow-x: auto;
  padding-bottom: 8px;
  scroll-snap-type: x proximity;
}
.proveedores-grid .prov-card {
  scroll-snap-align: start;
}
.prov-card,
.panel {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 16px;
}
.prov-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.prov-card__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}
.prov-badge {
  background: #dcfce7;
  color: #166534;
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 0.78rem;
  font-weight: 700;
  white-space: nowrap;
}
.prov-card small { color: #6b7280; }
.prov-card__stats { display: flex; flex-direction: column; gap: 2px; font-size: 0.88rem; color: #374151; }
.text-err { color: #b91c1c; }
.movimientos-lista {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.movimientos-lista li {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  padding-bottom: 8px;
  border-bottom: 1px solid #f3f4f6;
}
.movimientos-lista li small { margin-left: auto; color: #6b7280; }
.movimiento-ver {
  border: 1px solid #bfdbfe;
  background: #fff;
  color: #1d4ed8;
  border-radius: 999px;
  padding: 2px 10px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}
.estado-chip {
  background: #f3f4f6;
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 0.78rem;
  text-transform: capitalize;
}
.vacio { margin: 0; color: #6b7280; font-size: 0.9rem; }
@media (max-width: 640px) {
  .dual-grid { grid-template-columns: 1fr; }
}
</style>
