<script setup>
import { IonButton, IonList } from '@ionic/vue'
import { ArrowLeftRight, Eye, FileDown, Plus } from '@lucide/vue'
import AlertMessage from "../../../shared/ui/AlertMessage.vue";
import ConfirmDelete from "../../../shared/ui/ConfirmDelete.vue";
import DataTable from "../../../shared/ui/DataTable.vue";
import LimpiarFiltrosBtn from "../../../shared/ui/LimpiarFiltrosBtn.vue";
import FacturaFirmaModal from "../components/FacturaFirmaModal.vue";
import EmpresaSelect from "../../empresas/components/EmpresaSelect.vue";
import FacturaForm from "../components/FacturaForm.vue";
import FacturaDetailModal from "../components/FacturaDetailModal.vue";
import FacturaFiltros from "../components/FacturaFiltros.vue";
import FacturaPdfModal from "../components/FacturaPdfModal.vue";
import FacturaRechazoModal from "../components/FacturaRechazoModal.vue";
import BotonBase from "../../../shared/ui/BotonBase.vue";
import StatusBadge from "../../../shared/ui/StatusBadge.vue";
import { etiquetaEstado } from "../utils/formatoFacturas";
import { useFacturas } from "../composables/useFacturas";

/** La vista solo arma la pantalla: la lógica vive en useFacturas. */
const {
  canCreate,
  canEdit,
  canDelete,
  canRecibir,
  canAceptar,
  canRechazar,
  canPdf,
  descripcion,
  estadoOptions,
  columns,
  esAdmin,
  esCliente,
  empresaId,
  empresaOpciones,
  filasVisibles,
  total,
  page,
  limit,
  q,
  estadoFilter,
  loading,
  alert,
  recibir,
  detailOpen,
  detalle,
  detailLoading,
  esCreadorDetalle,
  openDetail,
  closeDetail,
  firmaFactura,
  firmaOpen,
  firma,
  firmaError,
  firmaSaving,
  openAceptar,
  confirmarAceptar,
  closeFirma,
  rechazoFactura,
  rechazoOpen,
  motivo,
  rechazoError,
  rechazoSaving,
  openRechazar,
  confirmarRechazo,
  closeRechazo,
  descargar,
  pdfOpen,
  pdfFactura,
  pdfUrl,
  pdfLoading,
  pdfError,
  abrirPdf,
  cerrarPdf,
  catalogos,
  cargarBodegasDestino,
  clienteQuery,
  formOpen,
  editingId,
  formModel,
  formErrors,
  saving,
  openCreate,
  openEdit,
  save,
  closeForm,
  confirmOpen,
  deleting,
  removing,
  askDelete,
  confirmDelete,
  closeConfirm,
  confirmCreateOpen,
  confirmarCreacion,
  closeConfirmCreate,
} = useFacturas();
</script>

<template>
  <section class="facturas-page">
    <header class="facturas-page__header">
      <div>
        <h1>Facturas</h1>
        <p>{{ descripcion }}</p>
      </div>
    </header>

    <div class="alert-flotante" data-test="alert-flotante">
      <Transition name="alert">
        <AlertMessage
          v-if="alert"
          :type="alert.type"
          :message="alert.message"
          @close="alert = null"
        />
      </Transition>
    </div>

    <div class="facturas-page__bloque">
      <div class="facturas-page__filtros">
        <EmpresaSelect
          v-if="esAdmin"
          v-model="empresaId"
          :empresas="empresaOpciones"
        />
        <FacturaFiltros v-model="estadoFilter" :options="estadoOptions" />
        <LimpiarFiltrosBtn
          :visible="Boolean(empresaId || estadoFilter || q)"
          @click="empresaId = ''; estadoFilter = ''; q = ''"
        />
        <div v-if="canCreate" class="facturas-page__crear">
          <BotonBase
            type="button"
            class="btn btn--primary"
            data-test="create-venta"
            @click="openCreate('venta')"
          >
            <Plus :size="16" aria-hidden="true" />
            <span>Nueva venta</span>
          </BotonBase>
          <BotonBase
            type="button"
            class="btn"
            data-test="create-traslado"
            @click="openCreate('traslado')"
          >
            <ArrowLeftRight :size="16" aria-hidden="true" />
            <span>Nuevo traslado</span>
          </BotonBase>
        </div>
      </div>

      <DataTable
        :columns="columns"
        :rows="filasVisibles"
        :total="total"
        :page="page"
        :limit="limit"
        :q="q"
        :search-placeholder="esAdmin ? 'Buscar por número, cliente o empresa...' : 'Buscar por número o cliente...'"
        :loading="loading"
        :can-create="false"
        :can-edit="false"
        :can-delete="false"
        @update:q="q = $event"
        @update:page="page = $event"
      >
        <template #cell-tipo_factura="{ row }">
          <span
            class="tipo-pill"
            :class="row.tipo_factura === 'traslado' || row.bodega_destino_id ? 'tipo-pill--traslado' : 'tipo-pill--venta'"
          >
            {{ row.tipo_factura === 'traslado' || row.bodega_destino_id ? 'Traslado' : 'Venta' }}
          </span>
        </template>
        <template #cell-cliente_nombre="{ row }">
          <span v-if="row.tipo_factura === 'traslado' || row.bodega_destino_id">
            {{ row.bodega_nombre || row.bodega?.nombre || 'Origen' }} → {{ row.bodega_destino_nombre || row.bodega_destino?.nombre || 'Destino' }}
          </span>
          <span v-else>{{ row.cliente_nombre || row.adquiriente?.nombre || '—' }}</span>
        </template>
        <template #cell-estado="{ value }">
          <StatusBadge
            :estado="etiquetaEstado(value).toLowerCase()"
            :label="etiquetaEstado(value)"
          />
        </template>

        <template #actions="{ row }">
          <IonList lines="none" class="acciones">
            <IonButton
              data-test="ver"
              type="button"
              class="btn btn--small"
              @click="openDetail(row)"
            >
              <Eye :size="14" aria-hidden="true" /><span>Ver</span>
            </IonButton>
            <IonButton
              v-if="canPdf"
              data-test="pdf"
              type="button"
              class="btn btn--small"
              @click="abrirPdf(row)"
              ><FileDown :size="14" aria-hidden="true" /><span
                >PDF</span
              ></IonButton
            >
          </IonList>
        </template>
      </DataTable>
    </div>

    <FacturaForm
      :open="formOpen"
      :titulo="
        editingId
          ? 'Editar factura'
          : formModel.tipo_factura === 'traslado'
            ? 'Nueva factura de traslado'
            : 'Nueva factura de venta'
      "
      :model-value="formModel"
      :clientes="catalogos.clientes"
      :cliente-query="clienteQuery"
      :empresas="esAdmin ? empresaOpciones : []"
      :bodegas="catalogos.bodegas"
      :bodegas-destino="catalogos.bodegasDestino"
      :tipos="catalogos.tipos"
      :submit-label="editingId ? 'Guardar cambios' : 'Crear factura'"
      :loading="saving"
      :server-errors="formErrors"
      @submit="save"
      @close="closeForm"
      @buscar-cliente="clienteQuery = $event"
      @bodega-origen-change="cargarBodegasDestino"
    />

    <FacturaDetailModal
      :open="detailOpen"
      :loading="detailLoading"
      :factura="detalle"
      :mostrar-empresa="esAdmin || esCliente"
      :can-aceptar="canAceptar"
      :can-rechazar="canRechazar"
      :can-recibir="canRecibir"
      :can-edit="canEdit"
      :can-delete="canDelete"
      :can-pdf="canPdf"
      :es-cliente="esCliente"
      :es-creador="esCreadorDetalle"
      @close="closeDetail"
      @aceptar="openAceptar"
      @rechazar="openRechazar"
      @recibir="recibir"
      @pdf="abrirPdf"
      @editar="(f) => { closeDetail(); openEdit(f) }"
      @eliminar="(f) => { closeDetail(); askDelete(f) }"
    />

    <FacturaPdfModal
      :open="pdfOpen"
      :loading="pdfLoading"
      :error="pdfError"
      :pdf-url="pdfUrl"
      :factura="pdfFactura"
      @close="cerrarPdf"
      @descargar="descargar"
    />

    <ConfirmDelete
      :open="confirmCreateOpen"
      :title="formModel.tipo_factura === 'traslado' ? 'Confirmar creación de traslado' : 'Confirmar creación de factura'"
      :message="
        formModel.tipo_factura === 'traslado'
          ? '¿Estás seguro de crear este traslado? Al confirmarlo, se enviará inmediatamente a la bodega de destino y no podrás modificarlo.'
          : '¿Estás seguro de crear esta venta? Al confirmarla, quedará completada de forma definitiva y ya no podrás editarla, eliminarla ni rechazarla.'
      "
      confirm-label="Sí, crear"
      loading-label="Creando..."
      variant="primary"
      :loading="saving"
      @confirm="confirmarCreacion"
      @cancel="closeConfirmCreate"
    />

    <FacturaRechazoModal
      :open="rechazoOpen"
      :factura="rechazoFactura"
      v-model:motivo="motivo"
      :error="rechazoError"
      :saving="rechazoSaving"
      @close="closeRechazo"
      @confirm="confirmarRechazo"
    />

    <FacturaFirmaModal
      :open="firmaOpen"
      :factura="firmaFactura"
      v-model:firma="firma"
      :error="firmaError"
      :saving="firmaSaving"
      @close="closeFirma"
      @confirm="confirmarAceptar"
    />

    <ConfirmDelete
      :open="confirmOpen"
      title="Eliminar factura"
      message="La factura se eliminará de forma permanente. Esta acción no se puede deshacer."
      :item-label="deleting?.numero || ''"
      :loading="removing"
      @confirm="confirmDelete"
      @cancel="closeConfirm"
    />
  </section>
</template>

<style scoped>
.facturas-page { display: flex; flex-direction: column; gap: 16px; }
.facturas-page__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
h1 { margin: 0; font-size: 1.5rem; }
p { margin: 4px 0 0; color: #6b7280; font-size: 0.9rem; }
.badge { background: #e0e7ff; color: #3730a3; border-radius: 999px; padding: 4px 10px; font-size: 0.8rem; font-weight: 600; }

/* Sin IonCard: la vista conserva el aspecto del resto de los menús. */
.facturas-page__bloque { display: flex; flex-direction: column; gap: 16px; }
.facturas-page__filtros { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.facturas-page__crear { margin-left: auto; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tipo-pill { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 600; }
.tipo-pill--venta { background: #eef2ff; color: #3730a3; }
.tipo-pill--traslado { background: #ecfdf5; color: #065f46; }
.acciones { display: flex; flex-wrap: wrap; gap: 4px; }

/* La alerta flota por encima de los modales (z-index 50). */
.alert-flotante { position: fixed; top: 16px; right: 16px; left: 16px; z-index: 100; max-width: 480px; margin-inline: auto; pointer-events: none; }
.alert-flotante :deep(.alert) { pointer-events: auto; margin-bottom: 0; box-shadow: 0 10px 30px rgb(0 0 0 / 15%); }

.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 1px solid #d1d5db; background: #fff; color: #374151; border-radius: 8px; padding: 8px 12px; cursor: pointer; }
.btn--small { padding: 5px 10px; font-size: 0.85rem; }
.btn--primary { background: #4f46e5; border-color: #4f46e5; color: #fff; }
.btn--danger { color: #b91c1c; border-color: #fca5a5; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }

/* `border: 0` evita el doble marco: Ionic pinta el suyo en shadow DOM. */
ion-button.btn { border: 0; --background: #fff; --color: #374151; --border-color: #d1d5db; --border-width: 1px; --border-style: solid; --border-radius: 8px; --box-shadow: none; text-transform: none; }
ion-button.btn--primary { --background: #4f46e5; --color: #fff; --border-color: #4f46e5; }
ion-button.btn--danger { --color: #b91c1c; --border-color: #fca5a5; }

.alert-enter-active, .alert-leave-active { transition: opacity 0.2s ease, transform 0.2s ease; }
.alert-enter-from, .alert-leave-to { opacity: 0; transform: translateY(-6px); }

/* En pantallas chicas el aviso va dentro del flujo y no tapa el menú. */
@media (max-width: 768px) { .alert-flotante { position: static; max-width: none; margin-inline: 0; } }
@media (prefers-reduced-motion: reduce) { .alert-enter-active, .alert-leave-active { transition: none; } }
</style>
