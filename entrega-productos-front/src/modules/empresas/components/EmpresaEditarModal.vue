<script setup>
import { computed, ref, watch } from 'vue'
import {
  Check,
  KeyRound,
  Pause,
  Pencil,
  Play,
  ShieldX,
  Trash2,
} from '@lucide/vue'
import ModalBase from '../../../shared/ui/ModalBase.vue'
import EtiquetaEstado from '../../../shared/ui/EtiquetaEstado.vue'
import { useAccesibilidadModal } from '../../../shared/composables/useAccesibilidadModal'

const props = defineProps({
  open: { type: Boolean, default: false },
  empresa: { type: Object, default: null },
  saving: { type: Boolean, default: false },
  passwordSaving: { type: Boolean, default: false },
  esMiEmpresa: { type: Boolean, default: false },
})

const emit = defineEmits([
  'close',
  'submit',
  'password-submit',
  'aprobar',
  'rechazar',
  'suspender',
  'reactivar',
  'eliminar',
])

useAccesibilidadModal(
  computed(() => props.open),
  () => emit('close'),
)

const activeTab = ref('datos')

const form = ref({
  razon_social: '',
  representante: '',
  correo: '',
  telefono: '',
  direccion: '',
})
const formError = ref('')

const passwordForm = ref({
  contrasena_actual: '',
  contrasena_nueva: '',
  confirmar: '',
})
const passwordError = ref('')

watch(
  () => [props.open, props.empresa],
  ([isOpen]) => {
    if (!isOpen) return
    activeTab.value = 'datos'
    formError.value = ''
    passwordError.value = ''
    form.value = {
      razon_social: props.empresa?.razon_social ?? '',
      representante: props.empresa?.representante ?? '',
      correo: props.empresa?.correo ?? '',
      telefono: props.empresa?.telefono ?? '',
      direccion: props.empresa?.direccion ?? '',
    }
    passwordForm.value = {
      contrasena_actual: '',
      contrasena_nueva: '',
      confirmar: '',
    }
  },
  { immediate: true },
)

function formatearFecha(value) {
  if (!value) return '—'
  const fecha = new Date(value)
  if (Number.isNaN(fecha.getTime())) return String(value)
  return fecha.toLocaleDateString('es-CO', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

function handleDatosSubmit() {
  formError.value = ''
  const payload = {
    razon_social: form.value.razon_social.trim(),
    representante: form.value.representante.trim(),
    correo: form.value.correo.trim(),
    telefono: form.value.telefono.trim(),
    direccion: form.value.direccion.trim(),
  }

  if (
    !payload.razon_social ||
    !payload.representante ||
    !payload.correo ||
    !payload.telefono ||
    !payload.direccion
  ) {
    formError.value = 'Completa todos los campos obligatorios.'
    return
  }
  if (/\s/.test(payload.correo) || !payload.correo.includes('@')) {
    formError.value = 'Ingresa un correo electrónico válido sin espacios.'
    return
  }
  if (!/^\d{7,15}$/.test(payload.telefono)) {
    formError.value = 'El teléfono debe tener entre 7 y 15 dígitos numéricos.'
    return
  }

  emit('submit', payload)
}

function handlePasswordSubmit() {
  passwordError.value = ''
  const actual = passwordForm.value.contrasena_actual
  const nueva = passwordForm.value.contrasena_nueva
  const confirmar = passwordForm.value.confirmar

  if (props.esMiEmpresa && (!actual || actual.length < 8)) {
    passwordError.value = 'Ingresa tu contraseña actual (mínimo 8 caracteres).'
    return
  }
  if (!nueva || nueva.length < 8) {
    passwordError.value = 'La nueva contraseña debe tener al menos 8 caracteres.'
    return
  }
  if (nueva !== confirmar) {
    passwordError.value = 'Las contraseñas no coinciden.'
    return
  }

  emit('password-submit', {
    ...(props.esMiEmpresa ? { contrasena_actual: actual } : {}),
    contrasena_nueva: nueva,
    confirmar,
  })
}
</script>

<template>
  <ModalBase
    :open="open"
    test-id="empresa-editar-modal"
    label="Editar empresa"
    max-width="700px"
    @close="emit('close')"
  >
    <header class="modal__header">
      <div class="modal__title-group">
        <h2>{{ empresa?.razon_social || 'Editar empresa' }}</h2>
        <EtiquetaEstado v-if="empresa?.estado" :estado="empresa.estado" />
      </div>
      <button type="button" class="modal__close" aria-label="Cerrar modal" @click="emit('close')">
        ×
      </button>
    </header>

    <div v-if="empresa" class="modal__body">
      <div class="modal-tabs" role="tablist" aria-label="Secciones de edición">
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'datos'"
          :class="['modal-tab', { 'modal-tab--active': activeTab === 'datos' }]"
          data-test="tab-editar-datos"
          @click="activeTab = 'datos'"
        >
          <Pencil :size="14" aria-hidden="true" />
          <span>Datos y estado</span>
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'contrasena'"
          :class="['modal-tab', { 'modal-tab--active': activeTab === 'contrasena' }]"
          data-test="tab-editar-contrasena"
          @click="activeTab = 'contrasena'"
        >
          <KeyRound :size="14" aria-hidden="true" />
          <span>Cambiar contraseña</span>
        </button>
      </div>

      <template v-if="activeTab === 'datos'">
        <dl class="info-summary">
          <div>
            <dt>NIT</dt>
            <dd>{{ empresa.nit || '—' }}</dd>
          </div>
          <div>
            <dt>Fecha de registro</dt>
            <dd>{{ formatearFecha(empresa.fecha_registro) }}</dd>
          </div>
          <div class="info-summary__full">
            <dt>Actividad</dt>
            <dd>
              {{ empresa.total_bodegueros ?? 0 }} bodegueros ·
              {{ empresa.total_bodegas ?? 0 }} bodegas ·
              {{ empresa.total_facturas ?? 0 }} facturas
            </dd>
          </div>
        </dl>

        <div v-if="empresa.motivo_rechazo" class="rechazo-box" data-test="editar-motivo-rechazo">
          <strong>Motivo de rechazo:</strong>
          <p>{{ empresa.motivo_rechazo }}</p>
        </div>

        <form class="edit-form" @submit.prevent="handleDatosSubmit">
          <div class="edit-grid">
            <label class="field">
              <span>Razón social *</span>
              <input
                v-model="form.razon_social"
                type="text"
                maxlength="100"
                required
                data-test="field-razon_social"
              />
            </label>

            <label class="field">
              <span>Representante legal *</span>
              <input
                v-model="form.representante"
                type="text"
                maxlength="100"
                required
                data-test="field-representante"
              />
            </label>

            <label class="field">
              <span>Correo *</span>
              <input
                v-model="form.correo"
                type="email"
                maxlength="100"
                required
                data-test="field-correo"
              />
            </label>

            <label class="field">
              <span>Teléfono *</span>
              <input
                v-model="form.telefono"
                type="text"
                inputmode="numeric"
                minlength="7"
                maxlength="15"
                required
                data-test="field-telefono"
              />
            </label>

            <label class="field field--full">
              <span>Dirección *</span>
              <input
                v-model="form.direccion"
                type="text"
                maxlength="200"
                required
                data-test="field-direccion"
              />
            </label>
          </div>

          <p v-if="formError" class="form-error">{{ formError }}</p>

          <div class="form-actions">
            <button
              type="submit"
              class="btn btn--primary"
              :disabled="saving"
              data-test="editar-guardar"
            >
              {{ saving ? 'Guardando...' : 'Guardar cambios' }}
            </button>
          </div>
        </form>

        <div v-if="!esMiEmpresa" class="admin-actions">
          <span class="admin-actions__label">Estado y administración</span>
          <div class="admin-actions__buttons">
            <button
              v-if="empresa.estado === 'pendiente'"
              type="button"
              class="btn btn--primary btn--small"
              data-test="editar-aprobar"
              @click="emit('aprobar', empresa)"
            >
              <Check :size="14" aria-hidden="true" /><span>Aprobar</span>
            </button>
            <button
              v-if="empresa.estado === 'pendiente'"
              type="button"
              class="btn btn--danger btn--small"
              data-test="editar-rechazar"
              @click="emit('rechazar', empresa)"
            >
              <ShieldX :size="14" aria-hidden="true" /><span>Rechazar</span>
            </button>
            <button
              v-if="empresa.estado === 'activa'"
              type="button"
              class="btn btn--small"
              data-test="editar-suspender"
              @click="emit('suspender', empresa)"
            >
              <Pause :size="14" aria-hidden="true" /><span>Suspender</span>
            </button>
            <button
              v-if="empresa.estado === 'suspendida' || empresa.estado === 'rechazada'"
              type="button"
              class="btn btn--primary btn--small"
              data-test="editar-reactivar"
              @click="emit('reactivar', empresa)"
            >
              <Play :size="14" aria-hidden="true" /><span>Reactivar</span>
            </button>
            <button
              v-if="(empresa.total_facturas ?? 0) === 0"
              type="button"
              class="btn btn--danger btn--small"
              data-test="editar-eliminar"
              @click="emit('eliminar', empresa)"
            >
              <Trash2 :size="14" aria-hidden="true" /><span>Eliminar</span>
            </button>
          </div>
        </div>
      </template>

      <form v-else class="edit-form" @submit.prevent="handlePasswordSubmit">
        <label v-if="esMiEmpresa" class="field">
          <span>Contraseña actual *</span>
          <input
            v-model="passwordForm.contrasena_actual"
            type="password"
            minlength="8"
            required
            placeholder="Tu contraseña actual"
            data-test="field-contrasena_actual"
          />
        </label>

        <label class="field">
          <span>Nueva contraseña *</span>
          <input
            v-model="passwordForm.contrasena_nueva"
            type="password"
            minlength="8"
            required
            placeholder="Mínimo 8 caracteres"
            data-test="field-contrasena_nueva"
          />
        </label>

        <label class="field">
          <span>Confirmar contraseña *</span>
          <input
            v-model="passwordForm.confirmar"
            type="password"
            minlength="8"
            required
            placeholder="Repite la nueva contraseña"
            data-test="field-confirmar"
          />
        </label>

        <p v-if="passwordError" class="form-error">{{ passwordError }}</p>

        <div class="form-actions">
          <button type="button" class="btn" @click="emit('close')">Cancelar</button>
          <button
            type="submit"
            class="btn btn--primary"
            :disabled="passwordSaving"
            data-test="editar-contrasena-submit"
          >
            {{ passwordSaving ? 'Actualizando...' : 'Actualizar contraseña' }}
          </button>
        </div>
      </form>
    </div>
  </ModalBase>
</template>

<style scoped>
.modal__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 24px;
  border-bottom: 1px solid #e2e8f0;
}

.modal__title-group {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.modal__title-group h2 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
}

.modal__close {
  border: 0;
  background: transparent;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.45rem;
  line-height: 1;
  color: #64748b;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.modal__close:hover {
  background: #f1f5f9;
  color: #0f172a;
}

.modal__body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 20px 24px 24px;
}

.modal-tabs {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 12px;
}

.modal-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: #475569;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.modal-tab:hover {
  background: #f8fafc;
  color: #0f172a;
}

.modal-tab--active {
  background: #f0fdfa;
  color: #0f766e;
  border-color: #99f6e4;
}

.info-summary {
  margin: 0;
  padding: 14px 16px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;
}

.info-summary__full {
  grid-column: 1 / -1;
}

.info-summary dt {
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #64748b;
}

.info-summary dd {
  margin: 3px 0 0;
  font-size: 0.9rem;
  font-weight: 500;
  color: #0f172a;
}

.rechazo-box {
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 10px;
  padding: 12px 14px;
  color: #991b1b;
  font-size: 0.88rem;
}

.rechazo-box p {
  margin: 4px 0 0;
}

.edit-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.edit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.84rem;
  font-weight: 600;
  color: #334155;
}

.field--full {
  grid-column: 1 / -1;
}

.field input {
  height: 40px;
  padding: 0 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 0.9rem;
  color: #0f172a;
  background: #ffffff;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.field input:focus {
  outline: none;
  border-color: #0d9488;
  box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.12);
}

.form-error {
  margin: 0;
  color: #dc2626;
  font-size: 0.84rem;
  font-weight: 500;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
}

.admin-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 16px;
  border-top: 1px solid #e2e8f0;
}

.admin-actions__label {
  font-size: 0.75rem;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.admin-actions__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  padding: 0 14px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #ffffff;
  color: #334155;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
}

.btn:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #94a3b8;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn--small {
  height: 34px;
  padding: 0 12px;
  font-size: 0.83rem;
}

.btn--primary {
  background: #0f766e;
  border-color: #0f766e;
  color: #ffffff;
}

.btn--primary:hover:not(:disabled) {
  background: #0d9488;
  border-color: #0d9488;
}

.btn--danger {
  background: #ffffff;
  border-color: #fca5a5;
  color: #b91c1c;
}

.btn--danger:hover:not(:disabled) {
  background: #fef2f2;
  border-color: #f87171;
}

@media (max-width: 600px) {
  .modal__header {
    padding: 16px 18px;
  }

  .modal__body {
    padding: 16px 18px 20px;
  }

  .edit-grid,
  .info-summary {
    grid-template-columns: 1fr;
  }
}
</style>
