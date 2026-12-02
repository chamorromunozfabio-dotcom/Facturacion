<script setup>
import { onMounted } from 'vue'
import { Building2, KeyRound, Pencil } from '@lucide/vue'
import AlertMessage from '../../../shared/ui/AlertMessage.vue'
import FormModal from '../../../shared/ui/FormModal.vue'
import StatusBadge from '../../../shared/ui/StatusBadge.vue'
import { useMiEmpresa } from '../composables/useMiEmpresa'

/** Perfil de la propia empresa: el rol `empresa` edita sus datos de contacto. */
const {
  empresa,
  canEdit,
  loading,
  alert,
  fields,
  form,
  formOpen,
  saving,
  passwordFields,
  passwordForm,
  passwordOpen,
  passwordSaving,
  load,
  openForm,
  closeForm,
  save,
  openPassword,
  closePassword,
  savePassword,
} = useMiEmpresa()

function formatearFecha(value) {
  if (!value) return '—'
  const fecha = new Date(value)
  if (Number.isNaN(fecha.getTime())) return String(value)
  return fecha.toLocaleDateString('es-CO', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

onMounted(load)
</script>

<template>
  <section class="mi-empresa-page">
    <header class="mi-empresa-page__header">
      <div>
        <h1>Mi empresa</h1>
        <p>Los datos de contacto y representación de tu empresa. Solo vos podés editarlos.</p>
      </div>
      <span class="badge">Perfil</span>
    </header>

    <AlertMessage v-if="alert" :type="alert.type" :message="alert.message" @close="alert = null" />

    <p v-if="loading" class="cargando">Cargando datos de tu empresa...</p>

    <section v-else-if="empresa" class="perfil-card" data-test="mi-empresa-perfil">
      <header class="perfil-card__header">
        <Building2 :size="22" aria-hidden="true" />
        <h2>{{ empresa.razon_social || 'Sin razón social' }}</h2>
        <StatusBadge v-if="empresa.estado" :estado="empresa.estado" />
      </header>

      <dl class="detalle-grid">
        <div>
          <dt>NIT</dt>
          <dd>{{ empresa.nit || '—' }}</dd>
        </div>
        <div>
          <dt>Representante legal</dt>
          <dd>{{ empresa.representante || '—' }}</dd>
        </div>
        <div>
          <dt>Correo</dt>
          <dd>{{ empresa.correo || '—' }}</dd>
        </div>
        <div>
          <dt>Teléfono</dt>
          <dd>{{ empresa.telefono || '—' }}</dd>
        </div>
        <div class="detalle-grid__full">
          <dt>Dirección</dt>
          <dd>{{ empresa.direccion || '—' }}</dd>
        </div>
        <div>
          <dt>Fecha de registro</dt>
          <dd>{{ formatearFecha(empresa.fecha_registro) }}</dd>
        </div>
        <div v-if="empresa.total_bodegas != null || empresa.total_bodegueros != null">
          <dt>Operación vinculada</dt>
          <dd>{{ empresa.total_bodegas ?? 0 }} bodegas · {{ empresa.total_bodegueros ?? 0 }} bodegueros</dd>
        </div>
      </dl>

      <div v-if="empresa.motivo_rechazo" class="rechazo-box" data-test="mi-empresa-motivo">
        <strong>Motivo de rechazo / suspensión:</strong>
        <p>{{ empresa.motivo_rechazo }}</p>
      </div>

      <p v-if="empresa.incompleto" class="nota" data-test="mi-empresa-incompleta">
        El backend todavía no entrega todos tus datos; la edición se habilita cuando
        <code>GET /empresas/{id}</code> esté disponible para tu cuenta.
      </p>

      <footer v-if="canEdit" class="perfil-card__footer">
        <button
          type="button"
          class="btn"
          data-test="cambiar-contrasena-empresa"
          @click="openPassword"
        >
          <KeyRound :size="14" aria-hidden="true" />
          <span>Cambiar contraseña</span>
        </button>
        <button
          type="button"
          class="btn btn--primary"
          data-test="editar-empresa"
          :disabled="empresa.incompleto"
          @click="openForm"
        >
          <Pencil :size="14" aria-hidden="true" />
          <span>Editar datos</span>
        </button>
      </footer>
    </section>

    <FormModal
      :open="formOpen"
      title="Editar mi empresa"
      :fields="fields"
      :model-value="form"
      submit-label="Guardar cambios"
      :loading="saving"
      @update:model-value="form = $event"
      @submit="save"
      @close="closeForm"
    />

    <FormModal
      :open="passwordOpen"
      title="Cambiar contraseña"
      :fields="passwordFields"
      :model-value="passwordForm"
      submit-label="Actualizar contraseña"
      :loading="passwordSaving"
      @update:model-value="passwordForm = $event"
      @submit="savePassword"
      @close="closePassword"
    />
  </section>
</template>

<style scoped>
.mi-empresa-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.mi-empresa-page__header {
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
.cargando {
  margin: 0;
  color: #6b7280;
}
.perfil-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.perfil-card__header {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  color: #0f766e;
}
.perfil-card__header h2 {
  margin: 0;
  font-size: 1.15rem;
  color: #111827;
}
.detalle-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 18px;
  margin: 0;
}
.detalle-grid__full {
  grid-column: 1 / -1;
}
dt {
  font-size: 0.78rem;
  color: #6b7280;
  font-weight: 600;
}
dd {
  margin: 2px 0 0;
  font-size: 0.95rem;
  color: #111827;
  word-break: break-word;
}
.nota {
  background: #fffbeb;
  border: 1px solid #fde68a;
  color: #92400e;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 0.85rem;
}
.perfil-card__footer {
  display: flex;
  justify-content: flex-end;
}
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid #d1d5db;
  background: #fff;
  color: #374151;
  border-radius: 8px;
  padding: 8px 14px;
  cursor: pointer;
  font-weight: 600;
}
.btn--primary {
  background: #0f766e;
  border-color: #0f766e;
  color: #fff;
}
.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
@media (max-width: 560px) {
  .detalle-grid {
    grid-template-columns: 1fr;
  }
}
</style>
