<script setup>
import { computed, ref, watch } from 'vue'
import { Building2, Power } from '@lucide/vue'
import AlertaMensaje from '../../../shared/ui/AlertaMensaje.vue'
import ModalConfirmacion from '../../../shared/ui/ModalConfirmacion.vue'
import TablaDatos from '../../../shared/ui/TablaDatos.vue'
import BotonLimpiarFiltros from '../../../shared/ui/BotonLimpiarFiltros.vue'
import EtiquetaEstado from '../../../shared/ui/EtiquetaEstado.vue'
import EmpresaCrearModal from '../components/EmpresaCrearModal.vue'
import EmpresaEditarModal from '../components/EmpresaEditarModal.vue'
import EmpresaGestionPanel from '../components/EmpresaGestionPanel.vue'
import EmpresaRechazoModal from '../components/EmpresaRechazoModal.vue'
import empresasApi from '../api/empresasApi'
import { useEmpresas } from '../composables/useEmpresas'

const empresaGestionada = ref(null)
const restaurandoDesdeUrl = ref(false)

function leerEmpresaIdDeUrl() {
  if (typeof window === 'undefined') return null
  return new URLSearchParams(window.location.search).get('empresa')
}

function actualizarUrlGestion(empresaId) {
  if (typeof window === 'undefined' || !window.history?.replaceState) return
  const url = new URL(window.location.href)
  if (empresaId) {
    url.searchParams.set('empresa', String(empresaId))
    if (!url.searchParams.get('seccion')) {
      url.searchParams.set('seccion', 'bodegas')
    }
  } else {
    url.searchParams.delete('empresa')
    url.searchParams.delete('seccion')
  }
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
}

function abrirGestion(row) {
  empresaGestionada.value = row
  actualizarUrlGestion(row.id)
}

function volverAEmpresas() {
  empresaGestionada.value = null
  actualizarUrlGestion(null)
}

const {
  rows,
  total,
  page,
  limit,
  q,
  estado,
  estadoOptions,
  loading,
  alert,
  rechazoOpen,
  rechazoEmpresa,
  motivoRechazo,
  rechazoError,
  rechazoSaving,
  editOpen,
  editEmpresa,
  editSaving,
  passwordSaving,
  crearOpen,
  crearSaving,
  crearError,
  crearFieldErrors,
  confirmOpen,
  deleting,
  removing,
  aprobar,
  suspender,
  reactivar,
  abrirEditar,
  closeEditar,
  guardarEdicion,
  guardarContrasena,
  abrirCrear,
  closeCrear,
  crearEmpresa,
  askDelete,
  cancelDelete,
  confirmDelete,
  abrirRechazo,
  closeRechazo,
  confirmarRechazo,
} = useEmpresas()

const mensajeEliminar = computed(() => {
  if (!deleting.value) return ''
  const bodegueros = deleting.value.total_bodegueros ?? 0
  const bodegas = deleting.value.total_bodegas ?? 0
  return `Se eliminará "${deleting.value.razon_social}" junto con ${bodegueros} bodegueros y ${bodegas} bodegas. Esta acción no se puede deshacer.`
})

const columns = [
  { key: 'razon_social', label: 'Razón social' },
  { key: 'nit', label: 'NIT' },
  { key: 'correo', label: 'Correo' },
  { key: 'estado', label: 'Estado' },
  { key: 'fecha_registro', label: 'Registro' },
]

watch(
  rows,
  async (lista) => {
    if (empresaGestionada.value) {
      const actualizada = lista.find((e) => e.id === empresaGestionada.value.id)
      if (actualizada) empresaGestionada.value = actualizada
      return
    }

    const empresaIdUrl = leerEmpresaIdDeUrl()
    if (!empresaIdUrl || restaurandoDesdeUrl.value) return

    const encontrada = lista.find((e) => String(e.id) === String(empresaIdUrl))
    if (encontrada) {
      empresaGestionada.value = encontrada
      return
    }

    if (typeof empresasApi.get !== 'function' || lista.length === 0) return
    restaurandoDesdeUrl.value = true
    try {
      const detalle = await empresasApi.get(empresaIdUrl)
      if (detalle?.id) {
        empresaGestionada.value = detalle
      } else {
        actualizarUrlGestion(null)
      }
    } catch {
      actualizarUrlGestion(null)
    } finally {
      restaurandoDesdeUrl.value = false
    }
  },
  { immediate: true },
)

async function handleConfirmDelete() {
  const idEliminada = deleting.value?.id
  await confirmDelete()
  if (
    idEliminada &&
    empresaGestionada.value?.id === idEliminada &&
    !rows.value.some((e) => e.id === idEliminada)
  ) {
    volverAEmpresas()
  }
}

function fecha(value) {
  if (!value) return '—'
  const fecha = new Date(value)
  if (Number.isNaN(fecha.getTime())) return String(value)
  return fecha.toLocaleDateString('es-CO', { year: 'numeric', month: '2-digit', day: '2-digit' })
}
</script>

<template>
  <section class="empresas-page">
    <template v-if="empresaGestionada">
      <AlertaMensaje
        v-if="alert"
        :type="alert.type"
        :message="alert.message"
        @close="alert = null"
      />

      <EmpresaGestionPanel
        :empresa="empresaGestionada"
        :can-create="false"
        @volver="volverAEmpresas"
        @editar="abrirEditar"
      />
    </template>

    <template v-else>
      <header class="empresas-page__header">
        <div>
          <h1>Empresas</h1>
          <p>
            Aprueba, rechaza o suspende las empresas que se registran en la plataforma.
          </p>
        </div>
      </header>

      <AlertaMensaje
        v-if="alert"
        :type="alert.type"
        :message="alert.message"
        @close="alert = null"
      />

      <div class="empresas-filtros">
        <label class="estado-filter">
          Estado
          <select v-model="estado" data-test="estado-filter">
            <option
              v-for="opcion in estadoOptions"
              :key="opcion.value"
              :value="opcion.value"
              :data-test="`estado-${opcion.value || 'todas'}`"
            >
              {{ opcion.label }}
            </option>
          </select>
        </label>
        <BotonLimpiarFiltros :visible="Boolean(estado || q)" @click="estado = ''; q = ''" />
      </div>

      <TablaDatos
        :columns="columns"
        :rows="rows"
        :total="total"
        :page="page"
        :limit="limit"
        :q="q"
        :loading="loading"
        create-label="Nueva empresa"
        :can-create="false"
        :can-edit="false"
        :can-delete="false"
        @update:q="q = $event"
        @update:page="page = $event"
        @create="abrirCrear"
      >
        <template #cell-estado="{ value }">
          <EtiquetaEstado :estado="value" />
        </template>
        <template #cell-fecha_registro="{ value }">
          {{ fecha(value) }}
        </template>

        <template #actions="{ row }">
          <button
            type="button"
            class="btn btn--small btn--primary"
            data-test="gestionar-empresa"
            @click="abrirGestion(row)"
          >
            <Building2 :size="14" aria-hidden="true" /><span>Gestionar</span>
          </button>
          <button
            v-if="row.estado === 'activa'"
            type="button"
            class="btn btn--small"
            data-test="toggle-estado-empresa"
            @click="suspender(row)"
          >
            <Power :size="14" aria-hidden="true" /><span>Desactivar</span>
          </button>
          <button
            v-else-if="row.estado === 'suspendida' || row.estado === 'rechazada'"
            type="button"
            class="btn btn--small"
            data-test="toggle-estado-empresa"
            @click="reactivar(row)"
          >
            <Power :size="14" aria-hidden="true" /><span>Activar</span>
          </button>
        </template>
      </TablaDatos>
    </template>

    <EmpresaCrearModal
      :open="crearOpen"
      :saving="crearSaving"
      :error="crearError"
      :field-errors="crearFieldErrors"
      @close="closeCrear"
      @submit="crearEmpresa"
    />

    <EmpresaEditarModal
      :open="editOpen"
      :empresa="editEmpresa"
      :saving="editSaving"
      :password-saving="passwordSaving"
      @close="closeEditar"
      @submit="guardarEdicion"
      @password-submit="guardarContrasena"
      @aprobar="aprobar"
      @rechazar="abrirRechazo"
      @suspender="suspender"
      @reactivar="reactivar"
      @eliminar="askDelete"
    />

    <ModalConfirmacion
      :open="confirmOpen"
      title="Eliminar empresa"
      :message="mensajeEliminar"
      :item-label="deleting?.razon_social || ''"
      :loading="removing"
      @confirm="handleConfirmDelete"
      @cancel="cancelDelete"
    />

    <EmpresaRechazoModal
      :open="rechazoOpen"
      :empresa="rechazoEmpresa"
      v-model:motivo="motivoRechazo"
      :error="rechazoError"
      :saving="rechazoSaving"
      @close="closeRechazo"
      @confirm="confirmarRechazo"
    />
  </section>
</template>

<style scoped>
.empresas-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.empresas-page__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

h1 {
  margin: 0;
  font-size: 1.5rem;
}

p {
  margin: 4px 0 0;
  color: #6b7280;
  font-size: 0.9rem;
}

.badge {
  background: #ccfbf1;
  color: #115e59;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.8rem;
  font-weight: 600;
}

.empresas-filtros {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.estado-filter {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.9rem;
  color: #374151;
}

.estado-filter select {
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 8px 10px;
  background: #fff;
  color: #1f2937;
}

.estado-tabs__btn.activo {
  background: #0f766e;
  border-color: #0f766e;
  color: #fff;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px solid #d1d5db;
  background: #fff;
  color: #374151;
  border-radius: 8px;
  padding: 8px 12px;
  cursor: pointer;
}

.btn--small {
  padding: 5px 10px;
  font-size: 0.85rem;
}

.btn--primary {
  background: #0f766e;
  border-color: #0f766e;
  color: #fff;
}

.btn--danger {
  color: #b91c1c;
  border-color: #fca5a5;
}
</style>
