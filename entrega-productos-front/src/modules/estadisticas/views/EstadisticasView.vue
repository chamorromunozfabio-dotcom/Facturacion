<script setup>
import { computed } from 'vue'
import AlertMessage from '../../../shared/ui/AlertMessage.vue'
import EstadisticasFiltros from '../components/EstadisticasFiltros.vue'
import DashboardAdmin from '../components/DashboardAdmin.vue'
import DashboardEmpresa from '../components/DashboardEmpresa.vue'
import DashboardBodeguero from '../components/DashboardBodeguero.vue'
import DashboardCliente from '../components/DashboardCliente.vue'
import { useEstadisticas } from '../composables/useEstadisticas'
import { rangoPorDefecto } from '../utils/formatoEstadisticas'

const {
  auth,
  descripcion,
  contextoRol,
  generadoPara,
  desde,
  hasta,
  empresaId,
  bodegaId,
  bodegueroId,
  tipoId,
  estado,
  resumen,
  invalido,
  loading,
  error,
  filtrosDisponibles,
  hayFiltrosActivos,
  sinDatos,
  cargar,
  aplicarPreset,
  limpiarFiltros,
} = useEstadisticas()

const DASHBOARDS = {
  admin: DashboardAdmin,
  empresa: DashboardEmpresa,
  bodeguero: DashboardBodeguero,
  cliente: DashboardCliente,
}

const vistaActiva = computed(() => DASHBOARDS[generadoPara.value] || DashboardBodeguero)

function aplicarMes() {
  const mes = rangoPorDefecto()
  desde.value = mes.desde
  hasta.value = mes.hasta
}
</script>

<template>
  <section class="estadisticas-page">
    <header class="estadisticas-header">
      <div>
        <h1>Estadísticas</h1>
        <p class="subtitle">{{ descripcion }}</p>
      </div>
      <span class="rol-badge" data-test="rol-badge">{{ contextoRol.badge }}</span>
    </header>

    <EstadisticasFiltros
      :rol="auth.role || generadoPara"
      :desde="desde"
      :hasta="hasta"
      :empresa-id="empresaId"
      :bodega-id="bodegaId"
      :bodeguero-id="bodegueroId"
      :tipo-id="tipoId"
      :estado="estado"
      :filtros-disponibles="filtrosDisponibles"
      :hay-filtros-activos="hayFiltrosActivos"
      :invalido="invalido"
      :loading="loading"
      @update:desde="desde = $event"
      @update:hasta="hasta = $event"
      @update:empresa-id="empresaId = $event"
      @update:bodega-id="bodegaId = $event"
      @update:bodeguero-id="bodegueroId = $event"
      @update:tipo-id="tipoId = $event"
      @update:estado="estado = $event"
      @preset="aplicarPreset"
      @preset-mes="aplicarMes"
      @recargar="cargar"
      @limpiar="limpiarFiltros"
    />

    <p v-if="invalido" class="aviso" data-test="rango-invalido">
      La fecha “desde” no puede ser mayor que “hasta”.
    </p>

    <AlertMessage v-if="error" :message="error" type="error" @close="error = ''" />

    <template v-if="!invalido">
      <p v-if="sinDatos" class="aviso" data-test="sin-datos">
        No hay datos para el período seleccionado.
      </p>
      <component :is="vistaActiva" v-else :resumen="resumen" />
    </template>
  </section>
</template>

<style scoped>
.estadisticas-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.rol-badge {
  background: #e0e7ff;
  color: #3730a3;
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 0.8rem;
  font-weight: 600;
}
h1 {
  margin: 0 0 6px;
  font-size: 1.6rem;
}
.subtitle {
  margin: 0 0 18px;
  color: #6b7280;
}
.aviso {
  background: #fffbeb;
  border: 1px solid #fde68a;
  color: #92400e;
  border-radius: 8px;
  padding: 10px;
  font-size: 0.85rem;
}
</style>
