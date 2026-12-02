<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Calendar } from '@lucide/vue'
import BotonBase from '../../../shared/ui/BotonBase.vue'
import CampoNative from '../../../shared/ui/CampoNative.vue'
import LimpiarFiltrosBtn from '../../../shared/ui/LimpiarFiltrosBtn.vue'
import { rangoPorDefecto, rangoPreset } from '../utils/estadisticas'

const props = defineProps({
  rol: { type: String, required: true },
  desde: { type: String, required: true },
  hasta: { type: String, required: true },
  empresaId: { type: [String, Number], default: '' },
  bodegaId: { type: [String, Number], default: '' },
  bodegueroId: { type: [String, Number], default: '' },
  tipoId: { type: [String, Number], default: '' },
  estado: { type: String, default: '' },
  filtrosDisponibles: { type: Object, required: true },
  hayFiltrosActivos: { type: Boolean, default: false },
  invalido: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:desde',
  'update:hasta',
  'update:empresaId',
  'update:bodegaId',
  'update:bodegueroId',
  'update:tipoId',
  'update:estado',
  'preset',
  'preset-mes',
  'recargar',
  'limpiar',
])

const presets = computed(() => {
  if (props.rol === 'admin') {
    return [
      { id: '30', label: '30 días', dias: 29 },
      { id: '90', label: 'Trimestre', dias: 89 },
      { id: '365', label: 'Año', dias: 364 },
    ]
  }
  if (props.rol === 'bodeguero') {
    return [
      { id: 'hoy', label: 'Hoy', dias: 0 },
      { id: '7', label: 'Últimos 7 días', dias: 6 },
      { id: 'mes', label: 'Este mes', mes: true },
    ]
  }
  return [
    { id: 'hoy', label: 'Hoy', dias: 0 },
    { id: '7', label: '7 días', dias: 6 },
    { id: '30', label: '30 días', dias: 29 },
  ]
})

function esActivo(preset) {
  const r = preset.mes ? rangoPorDefecto() : rangoPreset(preset.dias)
  return props.desde === r.desde && props.hasta === r.hasta
}

function seleccionarPreset(preset) {
  if (preset.mes) emit('preset-mes')
  else emit('preset', preset.dias)
}

const abiertoRango = ref(false)
const pasoRango = ref('desde')
const rangoRef = ref(null)

const textoRango = computed(() =>
  props.desde && props.hasta ? `${props.desde} — ${props.hasta}` : 'Rango de fechas',
)

const valorPaso = computed(() => (pasoRango.value === 'desde' ? props.desde : props.hasta))

function abrirRango() {
  abiertoRango.value = !abiertoRango.value
  if (abiertoRango.value) pasoRango.value = 'desde'
}

function seleccionarFechaPaso(valor) {
  if (!valor) return
  if (pasoRango.value === 'desde') {
    emit('update:desde', valor)
    if (props.hasta && valor > props.hasta) emit('update:hasta', valor)
    pasoRango.value = 'hasta'
  } else {
    emit('update:hasta', valor)
    abiertoRango.value = false
    pasoRango.value = 'desde'
  }
}

function cerrarSiFuera(evento) {
  if (!abiertoRango.value || !rangoRef.value) return
  if (!rangoRef.value.contains(evento.target)) abiertoRango.value = false
}

function cerrarEscape(evento) {
  if (evento.key === 'Escape' && abiertoRango.value) abiertoRango.value = false
}

onMounted(() => {
  document.addEventListener('click', cerrarSiFuera)
  document.addEventListener('keydown', cerrarEscape)
})

onUnmounted(() => {
  document.removeEventListener('click', cerrarSiFuera)
  document.removeEventListener('keydown', cerrarEscape)
})
</script>

<template>
  <div class="filtros-bloque">
    <div class="presets" role="group" aria-label="Rangos rápidos">
      <button
        v-for="preset in presets"
        :key="preset.id"
        type="button"
        class="pill"
        :class="{ 'pill--active': esActivo(preset) }"
        :data-test="`preset-${preset.id}`"
        @click="seleccionarPreset(preset)"
      >
        {{ preset.label }}
      </button>
    </div>

    <div class="filtros">
      <template v-if="rol !== 'bodeguero'">
        <div ref="rangoRef" class="rango-campo" data-test="rango-fechas">
          <span class="rango-campo__label">Rango de fechas</span>
          <div class="rango-input-wrap">
            <Calendar :size="16" class="rango-icon" aria-hidden="true" />
            <input
              type="text"
              readonly
              class="rango-input"
              data-test="rango-fechas-input"
              :value="textoRango"
              placeholder="Rango de fechas"
              aria-label="Rango de fechas"
              @click="abrirRango"
            />
          </div>
          <div v-show="abiertoRango" class="rango-popover" data-test="rango-popover">
            <div class="rango-pasos">
              <button
                type="button"
                class="paso-btn"
                :class="{ 'paso-btn--activo': pasoRango === 'desde' }"
                @click="pasoRango = 'desde'"
              >
                1. Desde
              </button>
              <button
                type="button"
                class="paso-btn"
                :class="{ 'paso-btn--activo': pasoRango === 'hasta' }"
                @click="pasoRango = 'hasta'"
              >
                2. Hasta
              </button>
            </div>
            <label class="rango-unica-fecha">
              {{ pasoRango === 'desde' ? 'Elige la fecha inicial (Desde)' : 'Ahora elige la fecha final (Hasta)' }}
              <CampoNative
                :model-value="valorPaso"
                :data-test="pasoRango"
                type="date"
                :min="pasoRango === 'hasta' ? desde : undefined"
                :aria-label="pasoRango === 'desde' ? 'Fecha desde' : 'Fecha hasta'"
                @update:model-value="seleccionarFechaPaso"
              />
            </label>
          </div>
        </div>
      </template>

      <label v-if="filtrosDisponibles.empresas?.length" data-test="filtro-empresa-wrap">
        {{ rol === 'cliente' ? 'Empresa proveedora' : 'Empresa' }}
        <select
          :value="empresaId"
          data-test="filtro-empresa"
          @change="emit('update:empresaId', $event.target.value)"
        >
          <option value="">Todas</option>
          <option v-for="item in filtrosDisponibles.empresas" :key="item.id" :value="item.id">
            {{ item.razon_social || item.nombre }}
          </option>
        </select>
      </label>

      <label v-if="filtrosDisponibles.bodegas?.length" data-test="filtro-bodega-wrap">
        Bodega
        <select
          :value="bodegaId"
          data-test="filtro-bodega"
          @change="emit('update:bodegaId', $event.target.value)"
        >
          <option value="">Todas mis bodegas</option>
          <option v-for="item in filtrosDisponibles.bodegas" :key="item.id" :value="item.id">
            {{ item.nombre }}
          </option>
        </select>
      </label>

      <label v-if="filtrosDisponibles.bodegueros?.length" data-test="filtro-bodeguero-wrap">
        Bodeguero
        <select
          :value="bodegueroId"
          data-test="filtro-bodeguero"
          @change="emit('update:bodegueroId', $event.target.value)"
        >
          <option value="">Todos</option>
          <option v-for="item in filtrosDisponibles.bodegueros" :key="item.id" :value="item.id">
            {{ item.nombre }}
          </option>
        </select>
      </label>

      <label v-if="filtrosDisponibles.tipos?.length" data-test="filtro-tipo-wrap">
        Tipo de producto
        <select
          :value="tipoId"
          data-test="filtro-tipo"
          @change="emit('update:tipoId', $event.target.value)"
        >
          <option value="">Todos</option>
          <option v-for="item in filtrosDisponibles.tipos" :key="item.id" :value="item.id">
            {{ item.nombre }}
          </option>
        </select>
      </label>

      <label v-if="filtrosDisponibles.estados?.length" data-test="filtro-estado-wrap">
        Estado
        <select
          :value="estado"
          data-test="filtro-estado"
          @change="emit('update:estado', $event.target.value)"
        >
          <option value="">Todas</option>
          <option
            v-for="item in filtrosDisponibles.estados"
            :key="item.value ?? item"
            :value="item.value ?? item"
          >
            {{ item.label ?? item }}
          </option>
        </select>
      </label>

      <BotonBase
        type="button"
        class="btn-actualizar"
        data-test="recargar"
        :disabled="invalido || loading"
        @click="emit('recargar')"
      >
        {{ loading ? 'Cargando...' : 'Actualizar' }}
      </BotonBase>

      <LimpiarFiltrosBtn :visible="hayFiltrosActivos" @click="emit('limpiar')" />
    </div>
  </div>
</template>

<style scoped>
.filtros-bloque {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 18px;
}
.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.pill {
  border: 1px solid #d1d5db;
  background: #fff;
  color: #374151;
  border-radius: 999px;
  padding: 6px 14px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.pill--active {
  background: var(--accent, #2563eb);
  border-color: var(--accent, #2563eb);
  color: #fff;
}
.filtros {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
}
label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.85rem;
  color: #374151;
}
select {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 8px 10px;
  background: #fff;
  color: #1f2937;
}
.rango-campo {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.rango-campo__label {
  font-size: 0.85rem;
  color: #374151;
}
.rango-input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.rango-icon {
  position: absolute;
  left: 10px;
  color: #6b7280;
  pointer-events: none;
}
.rango-input {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 8px 12px 8px 32px;
  background: #fff;
  color: #1f2937;
  cursor: pointer;
  min-width: 225px;
  font-variant-numeric: tabular-nums;
}
.rango-popover {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 30;
  min-width: 240px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 12px 24px rgb(0 0 0 / 12%);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rango-pasos {
  display: flex;
  gap: 6px;
}
.paso-btn {
  flex: 1;
  border: 1px solid #e5e7eb !important;
  background: #f9fafb !important;
  color: #4b5563 !important;
  border-radius: 6px !important;
  padding: 5px 8px !important;
  font-size: 0.78rem !important;
}
.paso-btn--activo {
  border-color: var(--accent, #2563eb) !important;
  background: #eff6ff !important;
  color: var(--accent, #2563eb) !important;
}
.rango-unica-fecha {
  font-size: 0.8rem;
  color: #374151;
}
.rango-popover :deep(input) {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 7px 10px;
  background: #fff;
  color: #1f2937;
}
.btn-actualizar {
  background: var(--accent, #2563eb);
  color: #fff;
  border: 0;
  border-radius: 8px;
  padding: 9px 16px;
  font-weight: 600;
  cursor: pointer;
}
.btn-actualizar:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
