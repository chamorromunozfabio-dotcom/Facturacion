<script setup>
import { computed, reactive, watch } from 'vue'
import { Eye, EyeOff, Power, Trash2 } from '@lucide/vue'
import ModalBase from './ModalBase.vue'
import BotonBase from './BotonBase.vue'
import { useModalA11y } from '../composables/useModalA11y'

/**
 * Modal reutilizable para crear o editar cualquier registro.
 * No guarda nada: avisa al padre con submit y close.
 *
 * fields: [{ key: 'nombre', label: 'Nombre', required: true, type: 'text' }]
 * Se usa con v-model:modelValue para recibir y devolver los valores.
 *
 * En edición (`editing`) puede mostrar además los botones de
 * activar/desactivar y eliminar: avisan al padre con toggle-estado y delete.
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  fields: { type: Array, default: () => [] },
  modelValue: { type: Object, default: () => ({}) },
  submitLabel: { type: String, default: 'Guardar' },
  loading: { type: Boolean, default: false },
  /** Fila que se está editando; si es null el modal está creando. */
  editing: { type: Object, default: null },
  canToggleEstado: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
  canToggleRow: { type: Function, default: () => true },
  canDeleteRow: { type: Function, default: () => true },
  hasExtraChanges: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'submit', 'close', 'toggle-estado', 'delete'])

/** Impide reactivar un registro en la UI cuando su empresa no está activa. */
const bloqueadoPorEmpresa = computed(() =>
  Boolean(
    props.editing?.estado === false &&
      props.editing?.empresa_estado &&
      props.editing.empresa_estado !== 'activa',
  ),
)

const puedeCambiarEstado = computed(
  () => props.editing && props.canToggleEstado && props.canToggleRow(props.editing),
)

const puedeEliminar = computed(
  () => props.editing && props.canDelete && props.canDeleteRow(props.editing),
)

useModalA11y(computed(() => props.open), () => emit('close'))

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function toRegExp(pattern) {
  return pattern instanceof RegExp ? pattern : new RegExp(pattern)
}

const form = reactive({ ...props.modelValue })
const inicial = reactive({ ...props.modelValue })
const errores = reactive({})
const verPasswords = reactive({})
const tocados = new Set()

function copiarObjeto(destino, origen) {
  Object.keys(destino).forEach((k) => delete destino[k])
  Object.assign(destino, origen ?? {})
}

function limpiarErrores() {
  Object.keys(errores).forEach((clave) => delete errores[clave])
  tocados.clear()
}

watch(
  () => props.modelValue,
  (value) => Object.assign(form, value),
  { deep: true },
)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      copiarObjeto(form, props.modelValue)
      copiarObjeto(inicial, props.modelValue)
      limpiarErrores()
    }
  },
  { immediate: true },
)

function mensaje(field, tipo = 'requerido') {
  const avisos = {
    requerido: `Escribe ${field.label.toLowerCase()}.`,
    longitud: `Máximo ${field.maxLength} caracteres.`,
    minlongitud: `Mínimo ${field.minLength} caracteres.`,
    formato: field.message || 'Revisa el formato de este dato.',
    correo: 'Escribe un correo válido, como nombre@empresa.com.',
    numero: 'Escribe un número.',
    entero: 'Debe ser un número entero.',
    minimo: `Mínimo ${field.min}.`,
    maximo: `Máximo ${field.max}.`,
  }
  return avisos[tipo] || avisos.requerido
}

function esNumerico(valor) {
  const texto = String(valor ?? '').trim()
  return texto !== '' && Number.isFinite(Number(texto))
}

/**
 * Filtra lo que el usuario escribe según la regla del campo. Así el dato que no
 * va (letras en un teléfono, espacios en un correo, más caracteres del máximo)
 * ni siquiera llega al modelo: se descarta al instante.
 */
function limpiarValor(field, valor) {
  let texto = String(valor ?? '')
  if (field.digitsOnly) texto = texto.replace(/[^0-9]/g, '')
  if (field.lettersDigitsOnly) texto = texto.replace(/[^A-Za-z0-9]/g, '')
  if (field.noSpaces) texto = texto.replace(/\s+/g, '')
  texto = texto.trimStart()
  if (field.maxLength) texto = texto.slice(0, field.maxLength)
  return texto
}

/**
 * Bloquea la tecla ANTES de que aparezca: en un campo de solo números, la "a"
 * nunca se escribe. Se permiten los atajos (Ctrl/Cmd+V) porque el filtro de
 * `limpiarValor` limpia también lo pegado.
 */
function bloquearTecla(field, evento) {
  if (!field || evento.ctrlKey || evento.metaKey || evento.altKey) return
  if (evento.key.length !== 1) return
  if (field.digitsOnly && !/[0-9]/.test(evento.key)) evento.preventDefault()
  else if (field.lettersDigitsOnly && !/[A-Za-z0-9]/.test(evento.key)) evento.preventDefault()
  else if (field.noSpaces && /\s/.test(evento.key)) evento.preventDefault()
}

function validarCampo(field) {
  const valor = form[field.key] ?? ''
  const texto = String(valor).trim()
  if (field.required && texto === '') return mensaje(field, 'requerido')
  if (!texto) return ''
  if (field.maxLength && texto.length > field.maxLength) return mensaje(field, 'longitud')
  if (field.minLength && texto.length < field.minLength) return mensaje(field, 'minlongitud')
  if (field.type === 'email' && !EMAIL_RE.test(texto)) return mensaje(field, 'correo')
  if (field.pattern && !toRegExp(field.pattern).test(texto)) return mensaje(field, 'formato')
  if (field.type === 'number' && !esNumerico(valor)) return mensaje(field, 'numero')
  if (field.type === 'number' && field.integer && !Number.isInteger(Number(valor))) {
    return mensaje(field, 'entero')
  }
  if (field.type === 'number' && field.min != null && Number(valor) < field.min) {
    return mensaje(field, 'minimo')
  }
  if (field.type === 'number' && field.max != null && Number(valor) > field.max) {
    return mensaje(field, 'maximo')
  }
  return ''
}

function setValue(key, value) {
  const field = props.fields.find((f) => f.key === key)
  form[key] = field ? limpiarValor(field, value) : value
  // Apenas el usuario toca el campo, el aviso aparece o se quita en vivo.
  tocados.add(key)
  const aviso = field ? validarCampo(field) : ''
  if (aviso) errores[key] = aviso
  else delete errores[key]
  emit('update:modelValue', { ...form })
}

/** El botón queda deshabilitado mientras haya un campo inválido o no haya cambios al editar. */
const camposInvalidos = computed(() => props.fields.some((field) => validarCampo(field)))
const sinCambios = computed(
  () =>
    Boolean(props.editing) &&
    !props.hasExtraChanges &&
    props.fields.every((field) => String(form[field.key] ?? '') === String(inicial[field.key] ?? '')),
)

function handleSubmit() {
  for (const field of props.fields) {
    const aviso = validarCampo(field)
    tocados.add(field.key)
    if (aviso) errores[field.key] = aviso
    else delete errores[field.key]
  }

  if (Object.keys(errores).length) return

  const payload = {}
  for (const field of props.fields) {
    const raw = form[field.key] ?? ''
    payload[field.key] = typeof raw === 'string' ? raw.trim() : raw
  }

  emit('update:modelValue', payload)
  emit('submit', payload)
}
</script>

<template>
  <ModalBase
    :open="open"
    test-id="modal"
    :label="title"
    max-width="600px"
    @close="emit('close')"
  >
    <header class="modal__header">
      <h2>{{ title }}</h2>
      <BotonBase
        data-test="close-x"
        type="button"
        class="modal__close"
        aria-label="Cerrar ventana"
        @click="emit('close')"
      >
        ×
      </BotonBase>
    </header>

    <form class="modal__body" @submit.prevent="handleSubmit">
      <div class="modal__fields">
        <div
          v-for="field in fields"
          :key="field.key"
          class="modal__field"
          :class="{ 'modal__field--full': field.type === 'textarea' || field.fullWidth }"
        >
          <label :for="`field-${field.key}`">
            {{ field.label }}
            <span v-if="field.required">*</span>
          </label>

          <textarea
            v-if="field.type === 'textarea'"
            :id="`field-${field.key}`"
            :data-test="`field-${field.key}`"
            :value="form[field.key] ?? ''"
            :placeholder="field.placeholder || ''"
            @input="setValue(field.key, $event.target.value)"
          />

          <select
            v-else-if="field.type === 'select'"
            :id="`field-${field.key}`"
            :data-test="`field-${field.key}`"
            :value="form[field.key] ?? ''"
            @change="setValue(field.key, $event.target.value)"
          >
            <option v-for="option in field.options" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>

          <div v-else-if="field.type === 'password'" class="pass-wrap">
            <input
              :id="`field-${field.key}`"
              :data-test="`field-${field.key}`"
              :type="verPasswords[field.key] ? 'text' : 'password'"
              :value="form[field.key] ?? ''"
              :placeholder="field.placeholder || ''"
              :disabled="Boolean(field.disabled)"
              @keydown="bloquearTecla(field, $event)"
              @input="setValue(field.key, $event.target.value)"
            />
            <button
              type="button"
              class="eye-btn"
              :aria-label="`Mostrar u ocultar ${field.label}`"
              @click="verPasswords[field.key] = !verPasswords[field.key]"
            >
              <EyeOff v-if="verPasswords[field.key]" :size="16" aria-hidden="true" />
              <Eye v-else :size="16" aria-hidden="true" />
            </button>
          </div>

          <input
            v-else
            :id="`field-${field.key}`"
            :data-test="`field-${field.key}`"
            :type="field.type || 'text'"
            :value="form[field.key] ?? ''"
            :placeholder="field.placeholder || ''"
            :disabled="Boolean(field.disabled)"
            :inputmode="field.digitsOnly || field.lettersDigitsOnly ? 'numeric' : undefined"
            @keydown="bloquearTecla(field, $event)"
            @input="setValue(field.key, $event.target.value)"
          />

          <small v-if="errores[field.key]" :data-test="`error-${field.key}`" class="campo-error">
            {{ errores[field.key] }}
          </small>
          <small v-else-if="field.hint" :data-test="`hint-${field.key}`" class="campo-hint">
            {{ field.hint }}
          </small>
        </div>
      </div>

      <slot name="extra" :form="form" />

      <footer class="modal__footer">
        <div
          v-if="editing && (puedeCambiarEstado || puedeEliminar)"
          class="modal__footer-actions"
          data-test="modal-actions"
        >
          <BotonBase
            v-if="puedeCambiarEstado"
            data-test="modal-toggle-estado"
            type="button"
            class="btn"
            :disabled="loading || bloqueadoPorEmpresa"
            :title="
              bloqueadoPorEmpresa
                ? 'No se puede activar mientras la empresa esté suspendida o inactiva'
                : undefined
            "
            @click="emit('toggle-estado', editing)"
          >
            <Power :size="14" aria-hidden="true" />
            <span>{{ editing.estado === false ? 'Activar' : 'Desactivar' }}</span>
          </BotonBase>
          <BotonBase
            v-if="puedeEliminar"
            data-test="modal-delete"
            type="button"
            class="btn btn--danger"
            :disabled="loading"
            @click="emit('delete', editing)"
          >
            <Trash2 :size="14" aria-hidden="true" />
            <span>Eliminar</span>
          </BotonBase>
        </div>
        <small v-if="camposInvalidos && !loading" class="campo-hint form-hint" data-test="form-hint">
          Completa los campos marcados para guardar.
        </small>
        <BotonBase data-test="cancel" type="button" class="btn" @click="emit('close')">
          Cancelar
        </BotonBase>
        <BotonBase
          data-test="submit"
          type="submit"
          class="btn btn--primary"
          :disabled="loading || camposInvalidos || sinCambios"
        >
          {{ loading ? 'Guardando...' : submitLabel }}
        </BotonBase>
      </footer>
    </form>
  </ModalBase>
</template>

<style scoped>
.modal__header { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid #e5e7eb; }
h2 { margin: 0; font-size: 1.1rem; }
.modal__close { border: 0; background: transparent; font-size: 1.6rem; cursor: pointer; color: #6b7280; }
.modal__body { padding: 20px; }
.modal__fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.modal__field { display: flex; flex-direction: column; gap: 4px; }
.modal__field--full { grid-column: 1 / -1; }
.modal__field label { font-size: 0.85rem; font-weight: 600; color: #374151; }
input, select, textarea { width: 100%; border: 1px solid #d1d5db; border-radius: 8px; padding: 8px; font: inherit; color: #1f2937; background: #fff; }
.pass-wrap { position: relative; display: flex; align-items: center; }
.pass-wrap input { padding-right: 36px; }
.eye-btn { position: absolute; right: 8px; border: 0; background: transparent; color: #6b7280; cursor: pointer; display: grid; place-items: center; padding: 4px; }
.campo-error { color: #b91c1c; font-size: 0.78rem; font-weight: 500; line-height: 1.25; }
.campo-hint { color: #6b7280; font-size: 0.75rem; line-height: 1.25; }
.modal__footer {
  position: sticky;
  bottom: 0;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  flex-wrap: wrap;
  margin: 16px -20px -20px;
  padding: 12px 20px;
  border-top: 1px solid #e5e7eb;
  z-index: 2;
}
.modal__footer-actions { display: flex; align-items: center; gap: 8px; margin-right: auto; }
.modal__footer .form-hint { margin-right: auto; align-self: center; color: #92400e; }
.btn { display: inline-flex; align-items: center; gap: 6px; border: 1px solid #d1d5db; background: #fff; border-radius: 8px; padding: 8px 14px; cursor: pointer; color: #1f2937; }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn--primary { background: #4f46e5; border-color: #4f46e5; color: #fff; }
.btn--danger { color: #b91c1c; border-color: #fca5a5; }
@media (max-width: 600px) {
  .modal__fields { grid-template-columns: 1fr; }
}
</style>
