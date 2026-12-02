<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { Eye, EyeOff, KeyRound, User } from '@lucide/vue'
import AlertMessage from '../../../shared/ui/AlertMessage.vue'
import { getErrorMessage } from '../../../shared/api/axios'
import { actualizarPerfil, cambiarContrasena } from '../api/perfil'
import { saveUser } from '../config/sessionTokens'
import { useAuthStore } from '../store/auth'

const auth = useAuthStore()

const alert = ref(null)
const savingPerfil = ref(false)
const savingPass = ref(false)

const perfilForm = reactive({
  telefono: String(auth.user?.telefono ?? ''),
  direccion: String(auth.user?.direccion ?? ''),
})

watch(
  () => auth.user,
  (u) => {
    if (!u) return
    perfilForm.telefono = String(u.telefono ?? '')
    perfilForm.direccion = String(u.direccion ?? '')
  },
)

onMounted(() => {
  if (typeof auth.fetchMe === 'function') auth.fetchMe().catch(() => {})
})

const passForm = reactive({
  contrasena_actual: '',
  contrasena_nueva: '',
  confirmar: '',
})

const verActual = ref(false)
const verNueva = ref(false)
const verConfirmar = ref(false)

const documento = computed(() => {
  const num = auth.user?.numero_documento || auth.user?.empresa?.nit
  if (!num) return 'Sin registrar'
  return auth.user?.tipo_documento ? `${auth.user.tipo_documento} ${num}` : num
})

const errorTelefono = computed(() => {
  const tel = String(perfilForm.telefono ?? '').trim()
  if (!tel) return ''
  if (!/^[0-9]{7,15}$/.test(tel)) return 'Solo dígitos, entre 7 y 15 caracteres.'
  return ''
})

const errorDireccion = computed(() => {
  const dir = String(perfilForm.direccion ?? '').trim()
  if (dir.length > 200) return 'Máximo 200 caracteres.'
  return ''
})

const hayCambiosPerfil = computed(
  () =>
    perfilForm.telefono !== String(auth.user?.telefono ?? '') ||
    perfilForm.direccion.trim() !== String(auth.user?.direccion ?? ''),
)

const puedeGuardarPerfil = computed(
  () =>
    !savingPerfil.value &&
    !errorTelefono.value &&
    !errorDireccion.value &&
    hayCambiosPerfil.value,
)

const errorActual = computed(() =>
  passForm.contrasena_actual.length > 0 && passForm.contrasena_actual.length < 8
    ? 'Mínimo 8 caracteres.'
    : '',
)

const errorNueva = computed(() => {
  if (!passForm.contrasena_nueva) return ''
  if (passForm.contrasena_nueva.length < 8) return 'Mínimo 8 caracteres.'
  if (passForm.contrasena_nueva.length > 72) return 'Máximo 72 caracteres.'
  return ''
})

const errorConfirmar = computed(() => {
  if (!passForm.confirmar) return ''
  if (passForm.confirmar !== passForm.contrasena_nueva) return 'Las contraseñas no coinciden.'
  return ''
})

const puedeGuardarPass = computed(
  () =>
    !savingPass.value &&
    passForm.contrasena_actual.length >= 8 &&
    passForm.contrasena_nueva.length >= 8 &&
    passForm.contrasena_nueva.length <= 72 &&
    passForm.contrasena_nueva === passForm.confirmar,
)

function bloquearNoNumerico(evento) {
  if (evento.ctrlKey || evento.metaKey || evento.altKey) return
  if (evento.key.length === 1 && !/[0-9]/.test(evento.key)) evento.preventDefault()
}

function onTelefonoInput(evento) {
  perfilForm.telefono = String(evento.target.value ?? '').replace(/[^0-9]/g, '').slice(0, 15)
}

async function guardarPerfil() {
  if (!puedeGuardarPerfil.value) return
  savingPerfil.value = true
  alert.value = null
  try {
    const payload = {
      telefono: perfilForm.telefono.trim(),
      direccion: perfilForm.direccion.trim(),
    }
    const actualizado = await actualizarPerfil(payload)
    if (auth.user) {
      auth.user = { ...auth.user, ...payload, ...(actualizado ?? {}) }
      await saveUser(auth.user)
    }
    alert.value = { type: 'success', message: 'Perfil actualizado correctamente.' }
  } catch (error) {
    alert.value = { type: 'error', message: getErrorMessage(error) }
  } finally {
    savingPerfil.value = false
  }
}

async function guardarContrasena() {
  if (!puedeGuardarPass.value) return
  savingPass.value = true
  alert.value = null
  try {
    await cambiarContrasena({
      contrasena_actual: passForm.contrasena_actual,
      contrasena_nueva: passForm.contrasena_nueva,
    })
    passForm.contrasena_actual = ''
    passForm.contrasena_nueva = ''
    passForm.confirmar = ''
    alert.value = { type: 'success', message: 'Contraseña actualizada correctamente.' }
  } catch (error) {
    alert.value = { type: 'error', message: getErrorMessage(error) }
  } finally {
    savingPass.value = false
  }
}
</script>

<template>
  <section class="perfil-page">
    <header class="perfil-page__header">
      <div>
        <h1>Mi perfil</h1>
        <p>Consulta los datos de tu cuenta y actualiza tu contacto o contraseña.</p>
      </div>
      <span class="badge">Cuenta</span>
    </header>

    <AlertMessage v-if="alert" :type="alert.type" :message="alert.message" @close="alert = null" />

    <div class="perfil-grid">
      <section class="card" data-test="perfil-datos">
        <h2><User :size="18" aria-hidden="true" /> Datos de cuenta</h2>

        <dl class="readonly-grid">
          <div>
            <dt>Nombre completo</dt>
            <dd>{{ auth.user?.nombre || '—' }}</dd>
          </div>
          <div>
            <dt>Correo electrónico</dt>
            <dd>{{ auth.user?.correo || '—' }}</dd>
          </div>
          <div>
            <dt>Rol</dt>
            <dd class="cap">{{ auth.role || '—' }}</dd>
          </div>
          <div>
            <dt>Documento / NIT</dt>
            <dd>{{ documento }}</dd>
          </div>
        </dl>

        <form class="form" @submit.prevent="guardarPerfil">
          <label>
            Teléfono *
            <input
              :value="perfilForm.telefono"
              data-test="perfil-telefono"
              type="text"
              inputmode="numeric"
              maxlength="15"
              placeholder="Solo números (7 a 15)"
              @keydown="bloquearNoNumerico"
              @input="onTelefonoInput"
            />
            <small v-if="errorTelefono" data-test="error-perfil-telefono" class="field-error">
              {{ errorTelefono }}
            </small>
          </label>

          <label>
            Dirección *
            <input
              v-model="perfilForm.direccion"
              data-test="perfil-direccion"
              type="text"
              maxlength="200"
              placeholder="Calle, carrera, ciudad"
            />
            <small v-if="errorDireccion" data-test="error-perfil-direccion" class="field-error">
              {{ errorDireccion }}
            </small>
          </label>

          <button
            type="submit"
            class="btn btn--primary"
            data-test="btn-guardar-perfil"
            :disabled="!puedeGuardarPerfil"
          >
            {{ savingPerfil ? 'Guardando...' : 'Guardar contacto' }}
          </button>
        </form>
      </section>

      <section class="card" data-test="perfil-seguridad">
        <h2><KeyRound :size="18" aria-hidden="true" /> Seguridad</h2>

        <form class="form" @submit.prevent="guardarContrasena">
          <label>
            Contraseña actual *
            <div class="pass-wrap">
              <input
                v-model="passForm.contrasena_actual"
                data-test="pass-actual"
                :type="verActual ? 'text' : 'password'"
                autocomplete="current-password"
              />
              <button
                type="button"
                class="eye-btn"
                aria-label="Mostrar u ocultar contraseña actual"
                @click="verActual = !verActual"
              >
                <EyeOff v-if="verActual" :size="16" aria-hidden="true" />
                <Eye v-else :size="16" aria-hidden="true" />
              </button>
            </div>
            <small v-if="errorActual" class="field-error">{{ errorActual }}</small>
          </label>

          <label>
            Nueva contraseña *
            <div class="pass-wrap">
              <input
                v-model="passForm.contrasena_nueva"
                data-test="pass-nueva"
                :type="verNueva ? 'text' : 'password'"
                autocomplete="new-password"
              />
              <button
                type="button"
                class="eye-btn"
                aria-label="Mostrar u ocultar nueva contraseña"
                @click="verNueva = !verNueva"
              >
                <EyeOff v-if="verNueva" :size="16" aria-hidden="true" />
                <Eye v-else :size="16" aria-hidden="true" />
              </button>
            </div>
            <small v-if="errorNueva" class="field-error">{{ errorNueva }}</small>
          </label>

          <label>
            Confirmar nueva contraseña *
            <div class="pass-wrap">
              <input
                v-model="passForm.confirmar"
                data-test="pass-confirmar"
                :type="verConfirmar ? 'text' : 'password'"
                autocomplete="new-password"
              />
              <button
                type="button"
                class="eye-btn"
                aria-label="Mostrar u ocultar confirmación"
                @click="verConfirmar = !verConfirmar"
              >
                <EyeOff v-if="verConfirmar" :size="16" aria-hidden="true" />
                <Eye v-else :size="16" aria-hidden="true" />
              </button>
            </div>
            <small v-if="errorConfirmar" data-test="error-pass-confirmar" class="field-error">
              {{ errorConfirmar }}
            </small>
          </label>

          <button
            type="submit"
            class="btn btn--primary"
            data-test="btn-guardar-pass"
            :disabled="!puedeGuardarPass"
          >
            {{ savingPass ? 'Actualizando...' : 'Actualizar contraseña' }}
          </button>
        </form>
      </section>
    </div>
  </section>
</template>

<style scoped>
.perfil-page { display: flex; flex-direction: column; gap: 16px; }
.perfil-page__header { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
h1 { margin: 0; font-size: 1.5rem; }
.perfil-page__header p { margin: 4px 0 0; color: #6b7280; font-size: 0.9rem; }
.badge { background: #e0e7ff; color: #3730a3; border-radius: 999px; padding: 4px 10px; font-size: 0.8rem; font-weight: 600; }
.perfil-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }
.card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 16px; }
h2 { margin: 0; font-size: 1.05rem; display: flex; align-items: center; gap: 8px; }
.readonly-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 0; padding-bottom: 12px; border-bottom: 1px solid #f3f4f6; }
dt { font-size: 0.78rem; color: #6b7280; }
dd { margin: 2px 0 0; font-weight: 600; word-break: break-word; }
.cap { text-transform: capitalize; }
.form { display: flex; flex-direction: column; gap: 12px; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 0.86rem; font-weight: 600; color: #374151; }
input { width: 100%; border: 1px solid #d1d5db; border-radius: 8px; padding: 9px 10px; font: inherit; font-weight: 400; }
.pass-wrap { position: relative; display: flex; align-items: center; }
.pass-wrap input { padding-right: 38px; }
.eye-btn { position: absolute; right: 8px; border: 0; background: transparent; color: #6b7280; cursor: pointer; display: grid; place-items: center; padding: 4px; }
.field-error { color: #b91c1c; font-size: 0.78rem; font-weight: 500; }
.btn { align-self: flex-start; border: 0; border-radius: 8px; padding: 9px 16px; font-weight: 600; cursor: pointer; }
.btn--primary { background: var(--accent, #2563eb); color: #fff; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
</style>
