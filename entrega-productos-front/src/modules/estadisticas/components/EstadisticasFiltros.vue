<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Calendar } from '@lucide/vue'
import BotonBase from '../../../shared/ui/BotonBase.vue'
import InputNativo from '../../../shared/ui/InputNativo.vue'
import LimpiarFiltrosBtn from '../../../shared/ui/LimpiarFiltrosBtn.vue'
import { fechaHoyISO } from '../utils/formatoEstadisticas'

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
  'recargar',
  'limpiar',
])

const abiertoRango = ref(false)
const rangoRef = ref(null)
const hoy = computed(() => fechaHoyISO())

const textoRango = computed(() =>
  props.desde && props.hasta ? `${props.desde} — ${props.hasta}` : 'Fechas',
)

function onDesdeChange(valor) {
  const acotada = valor && valor > hoy.value ? hoy.value : valor
  emit('update:desde', acotada)
  if (acotada && props.hasta && acotada > props.hasta) emit('update:hasta', acotada)
}

function onHastaChange(valor) {
  const acotada = valor && valor > hoy.value ? hoy.value : valor
  emit('update:hasta', acotada)
  if (acotada && props.desde && acotada < props.desde) emit('update:desde', acotada)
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
    <div class="filtros">
      <div ref="rangoRef" class="rango-campo" data-test="rango-fechas">
        <span class="rango-campo__label">Fechas</span>
        <div class="rango-input-wrap">
          <Calendar :size="15" class="rango-icon" aria-hidden="true" />
          <input
            type="text"
            readonly
            class="rango-input"
            data-test="rango-fechas-input"
            :value="textoRango"
            placeholder="Fechas"
            aria-label="Rango de fechas"
            @click="abiertoRango = !abiertoRango"
          />
        </div>
        <div v-show="abiertoRango" class="rango-popover" data-test="rango-popover">
          <label>
            Desde
            <InputNativo
              :model-value="desde"
              data-test="filtro-desde"
              type="date"
              :max="hasta && hasta < hoy ? hasta : hoy"
              aria-label="Fecha desde"
              @update:model-value="onDesdeChange"
            />
          </label>
          <label>
            Hasta
            <InputNativo
              :model-value="hasta"
              data-test="filtro-hasta"
              type="date"
              :min="desde || undefined"
              :max="hoy"
              aria-label="Fecha hasta"
              @update:model-value="onHastaChange"
            />
          </label>
          <button type="button" class="rango-listo" @click="abiertoRango = false">Listo</button>
        </div>
      </div>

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
        {{ rol === 'admin' ? 'Estado de empresa' : 'Estado de factura' }}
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
  left: 9px;
  color: #6b7280;
  pointer-events: none;
}
.rango-input {
  height: 40px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 0 10px 0 30px;
  background: #fff;
  color: #1f2937;
  cursor: pointer;
  width: 215px;
  font-size: 0.84rem;
  font-variant-numeric: tabular-nums;
}
.rango-popover {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 30;
  min-width: 220px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 12px 24px rgb(0 0 0 / 12%);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rango-popover :deep(input) {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 7px 10px;
  background: #fff;
  color: #1f2937;
}
.rango-listo {
  align-self: flex-end;
  border: 1px solid #d1d5db;
  background: #f9fafb;
  color: #374151;
  border-radius: 6px;
  padding: 4px 10px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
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
