<script setup>
import * as vueRouter from 'vue-router'
import { computed, ref } from 'vue'
import { Building2, FileText, ShieldAlert, Trophy, Users, Warehouse } from '@lucide/vue'
import { formatearValor } from '../utils/formatoEstadisticas'
import GraficoActividadMensual from './GraficoActividadMensual.vue'
import GraficoTortaUsuarios from './GraficoTortaUsuarios.vue'

const props = defineProps({
  resumen: { type: Object, required: true },
})

const router = typeof vueRouter.useRouter === 'function' ? vueRouter.useRouter() : null
const ordenRanking = ref('completadas')

function irAEmpresas() {
  if (router) router.push({ name: 'empresas' })
}

const plataforma = computed(() => props.resumen.plataforma ?? {})
const rolesUsuario = computed(() => plataforma.value.usuarios_por_rol ?? {})

const rankingOrdenado = computed(() => {
  const lista = [...(props.resumen.ranking_empresas ?? [])]
  return lista.sort((a, b) => {
    const valA = ordenRanking.value === 'completadas' ? Number(a.completadas ?? 0) : Number(a.facturas ?? 0)
    const valB = ordenRanking.value === 'completadas' ? Number(b.completadas ?? 0) : Number(b.facturas ?? 0)
    return valB - valA
  })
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

    <section class="macro-grid" data-test="plataforma-admin">
      <article class="macro-card">
        <div class="macro-card__top">
          <span>Total de usuarios</span>
          <Users :size="18" aria-hidden="true" />
        </div>
        <strong class="num">{{ formatearValor(plataforma.usuarios_total ?? 0) }}</strong>
        <small class="macro-desglose">
          Admin: {{ rolesUsuario.admin ?? 0 }} · Empresa: {{ rolesUsuario.empresa ?? 0 }} ·
          Bodeguero: {{ rolesUsuario.bodeguero ?? 0 }} · Cliente: {{ rolesUsuario.cliente ?? 0 }}
        </small>
      </article>

      <article class="macro-card">
        <div class="macro-card__top">
          <span>Bodegas activas / totales</span>
          <Warehouse :size="18" aria-hidden="true" />
        </div>
        <strong class="num">
          {{ formatearValor(plataforma.bodegas_activas ?? 0) }} / {{ formatearValor(plataforma.bodegas_totales ?? 0) }}
        </strong>
        <small class="macro-desglose">Puntos de despacho registrados</small>
      </article>

      <article class="macro-card">
        <div class="macro-card__top">
          <span>Empresas por estado</span>
          <Building2 :size="18" aria-hidden="true" />
        </div>
        <strong class="num">{{ formatearValor(plataforma.empresas_activas ?? 0) }} activas</strong>
        <small class="macro-desglose">
          Pendientes: {{ plataforma.empresas_pendientes ?? 0 }} ·
          Suspendidas / Rechazadas: {{ plataforma.empresas_suspendidas_rechazadas ?? 0 }}
        </small>
      </article>

      <article class="macro-card">
        <div class="macro-card__top">
          <span>Total de facturas registradas</span>
          <FileText :size="18" aria-hidden="true" />
        </div>
        <strong class="num">{{ formatearValor(plataforma.total_facturas ?? resumen.gobernanza?.volumen_facturas ?? 0) }}</strong>
        <small class="macro-desglose">Histórico acumulado o según filtro</small>
      </article>
    </section>

    <div class="split-60-40">
      <section class="panel">
        <header class="ranking-head">
          <div>
            <h2><Trophy :size="18" aria-hidden="true" /> Ranking de empresas</h2>
            <small class="ranking-sub">
              Ordenado de mayor a menor por {{ ordenRanking === 'completadas' ? 'facturas completadas (firmadas + recibidas)' : 'facturas totales registradas' }}.
            </small>
          </div>
          <label class="ranking-filtro">
            <span>Ordenar por</span>
            <select v-model="ordenRanking" data-test="ranking-orden">
              <option value="completadas">Completadas</option>
              <option value="totales">Totales</option>
            </select>
          </label>
        </header>

        <div v-if="rankingOrdenado.length" class="ranking-lista">
          <article v-for="(emp, idx) in rankingOrdenado" :key="emp.id ?? idx" class="ranking-item">
            <span class="ranking-pos" :class="{ 'ranking-pos--top': idx < 3 }">#{{ idx + 1 }}</span>
            <div class="ranking-info">
              <strong>{{ emp.razon_social }}</strong>
              <small>
                {{ emp.bodegas }} bodegas ·
                <span class="num">{{ emp.completadas ?? 0 }}</span> completadas de
                <span class="num">{{ emp.facturas }}</span> totales
              </small>
            </div>
            <div class="ranking-efectividad">
              <strong class="num">
                {{ ordenRanking === 'completadas' ? (emp.completadas ?? 0) : emp.facturas }}
                {{ ordenRanking === 'completadas' ? 'completadas' : 'totales' }}
              </strong>
              <small class="num">Efectividad: {{ emp.efectividad ?? 0 }}%</small>
            </div>
          </article>
        </div>
        <p v-else class="vacio">Sin empresas registradas en este periodo.</p>
      </section>

      <GraficoTortaUsuarios
        :roles="rolesUsuario"
        titulo="Usuarios por rol"
      />
    </div>

    <GraficoActividadMensual
      :serie="resumen.serie_temporal"
      titulo="Entregas completadas vs rechazadas"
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
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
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
  gap: 6px;
}
.macro-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #6b7280;
  font-size: 0.85rem;
  font-weight: 600;
}
.macro-card strong {
  font-size: 1.55rem;
  color: #111827;
}
.macro-desglose {
  color: #6b7280;
  font-size: 0.78rem;
  line-height: 1.35;
}
.split-60-40 {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 16px;
}
.ranking-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.ranking-sub {
  display: block;
  margin-top: 3px;
  color: #6b7280;
  font-size: 0.78rem;
}
h2 {
  margin: 0;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}
.ranking-filtro {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  color: #6b7280;
  font-weight: 600;
}
.ranking-filtro select {
  height: 36px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0 10px;
  background: #fff;
  color: #111827;
}
.ranking-lista {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 250px;
  overflow-y: auto;
  padding-right: 4px;
}
.ranking-item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f9fafb;
}
.ranking-pos {
  font-weight: 700;
  color: #6b7280;
  min-width: 28px;
}
.ranking-pos--top {
  color: #d97706;
}
.ranking-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ranking-info small {
  color: #6b7280;
  font-size: 0.78rem;
}
.ranking-efectividad {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}
.ranking-efectividad small {
  color: #6b7280;
  font-size: 0.75rem;
}
.vacio {
  margin: 0;
  color: #6b7280;
  font-size: 0.9rem;
}
@media (max-width: 820px) {
  .split-60-40 {
    grid-template-columns: 1fr;
  }
}
</style>
