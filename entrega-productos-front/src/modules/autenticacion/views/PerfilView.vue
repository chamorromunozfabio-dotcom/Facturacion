<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { Building2, Eye, EyeOff, KeyRound, User } from '@lucide/vue'
import AlertaMensaje from '../../../shared/ui/AlertaMensaje.vue'
import EtiquetaEstado from '../../../shared/ui/EtiquetaEstado.vue'
import { getErrorMessage } from '../../../shared/api/clienteHttp'
import { actualizarPerfil, cambiarContrasena } from '../api/perfilApi'
import bodegasApi from '../../gestion/api/bodegasApi'
import { saveUser } from '../config/almacenSesion'
import { useAuthStore } from '../store/autenticacionStore'

const auth = useAuthStore()

const alert = ref(null)
const savingPerfil = ref(false)
const savingEmpresa = ref(false)
const savingPass = ref(false)

const esEmpresa = computed(() => auth.role === 'empresa')
const esBodeguero = computed(() => auth.role === 'bodeguero')
const empresa = computed(() => auth.user?.empresa ?? null)
const bodegaAsignada = ref(null)

const empresaCuentaNombre = computed(
  () =>
    auth.user?.empresa?.razon_social ||
    auth.user?.empresa_nombre ||
    bodegaAsignada.value?.empresa_nombre ||
    '',
)

const bodegaCuentaNombre = computed(
  () =>
    auth.user?.bodega?.nombre ||
    auth.user?.bodega_nombre ||
    bodegaAsignada.value?.nombre ||
    '',
)

const perfilForm = reactive({
  telefono: String(auth.user?.telefono ?? ''),
  direccion: String(auth.user?.direccion ?? ''),
})

const empresaForm = reactive({
  razon_social: String(auth.user?.empresa?.razon_social ?? ''),
  representante: String(auth.user?.empresa?.representante ?? ''),
  correo: String(auth.user?.empresa?.correo ?? ''),
  telefono: String(auth.user?.empresa?.telefono ?? ''),
  direccion: String(auth.user?.empresa?.direccion ?? ''),
})

function syncFormsFromUser(u, prev) {
  if (!u) return
  const perfilSinEditar =
    !prev ||
    (perfilForm.telefono === String(prev.telefono ?? '') &&
      perfilForm.direccion === String(prev.direccion ?? ''))
  if (perfilSinEditar) {
    perfilForm.telefono = String(u.telefono ?? '')
    perfilForm.direccion = String(u.direccion ?? '')
  }

  const empresaSinEditar =
    !prev?.empresa ||
    (empresaForm.razon_social === String(prev.empresa.razon_social ?? '') &&
      empresaForm.representante === String(prev.empresa.representante ?? '') &&
      empresaForm.correo === String(prev.empresa.correo ?? '') &&
      empresaForm.telefono === String(prev.empresa.telefono ?? '') &&
      empresaForm.direccion === String(prev.empresa.direccion ?? ''))
  if (u.empresa && empresaSinEditar) {
    empresaForm.razon_social = String(u.empresa.razon_social ?? '')
    empresaForm.representante = String(u.empresa.representante ?? '')
    empresaForm.correo = String(u.empresa.correo ?? '')
    empresaForm.telefono = String(u.empresa.telefono ?? '')
    empresaForm.direccion = String(u.empresa.direccion ?? '')
  }
}

watch(() => auth.user, syncFormsFromUser, { deep: true })

async function cargarBodegaCuenta() {
  if (!esBodeguero.value || auth.user?.bodega?.nombre || auth.user?.bodega_nombre) return
  try {
    const res = await bodegasApi.list({ page: 1, limit: 100 })
    const lista = res?.data ?? []
    const propia = lista.find(
      (b) => auth.user?.id != null && String(b.bodeguero_id) === String(auth.user.id),
    )
    const sinCampoResponsable = lista.length === 1 && lista[0].bodeguero_id === undefined
    bodegaAsignada.value = propia ?? (sinCampoResponsable ? lista[0] : null)
  } catch {
    bodegaAsignada.value = null
  }
}

onMounted(() => {
  if (typeof auth.fetchMe === 'function') auth.fetchMe().catch(() => {})
  cargarBodegaCuenta()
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

function formatearFecha(value) {
  if (!value) return '—'
  const fecha = new Date(value)
  if (Number.isNaN(fecha.getTime())) return String(value)
  return fecha.toLocaleDateString('es-CO', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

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

const errorEmpresaRazon = computed(() => {
  const val = String(empresaForm.razon_social ?? '').trim()
  if (!val) return 'La razón social es obligatoria.'
  if (val.length > 100) return 'Máximo 100 caracteres.'
  return ''
})

const errorEmpresaRepresentante = computed(() => {
  const val = String(empresaForm.representante ?? '').trim()
  if (!val) return 'El representante legal es obligatorio.'
  if (val.length > 100) return 'Máximo 100 caracteres.'
  return ''
})

const errorEmpresaCorreo = computed(() => {
  const val = String(empresaForm.correo ?? '').trim()
  if (!val) return 'El correo es obligatorio.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return 'Escribe un correo válido, como nombre@empresa.com.'
  return ''
})

const errorEmpresaTelefono = computed(() => {
  const val = String(empresaForm.telefono ?? '').trim()
  if (!val) return 'El teléfono es obligatorio.'
  if (!/^[0-9]{7,15}$/.test(val)) return 'Solo dígitos, entre 7 y 15 caracteres.'
  return ''
})

const errorEmpresaDireccion = computed(() => {
  const val = String(empresaForm.direccion ?? '').trim()
  if (!val) return 'La dirección es obligatoria.'
  if (val.length > 200) return 'Máximo 200 caracteres.'
  return ''
})

const hayCambiosEmpresa = computed(() => {
  if (!empresa.value) return false
  return (
    empresaForm.razon_social.trim() !== String(empresa.value.razon_social ?? '').trim() ||
    empresaForm.representante.trim() !== String(empresa.value.representante ?? '').trim() ||
    empresaForm.correo.trim() !== String(empresa.value.correo ?? '').trim() ||
    empresaForm.telefono.trim() !== String(empresa.value.telefono ?? '').trim() ||
    empresaForm.direccion.trim() !== String(empresa.value.direccion ?? '').trim()
  )
})

const puedeGuardarEmpresa = computed(
  () =>
    Boolean(empresa.value) &&
    !savingEmpresa.value &&
    !errorEmpresaRazon.value &&
    !errorEmpresaRepresentante.value &&
    !errorEmpresaCorreo.value &&
    !errorEmpresaTelefono.value &&
    !errorEmpresaDireccion.value &&
    hayCambiosEmpresa.value,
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

function onEmpresaTelefonoInput(evento) {
  empresaForm.telefono = String(evento.target.value ?? '').replace(/[^0-9]/g, '').slice(0, 15)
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

async function guardarEmpresa() {
  if (!puedeGuardarEmpresa.value) return
  savingEmpresa.value = true
  alert.value = null
  try {
    const payload = {
      razon_social: empresaForm.razon_social.trim(),
      representante: empresaForm.representante.trim(),
      correo: empresaForm.correo.trim(),
      telefono: empresaForm.telefono.trim(),
      direccion: empresaForm.direccion.trim(),
    }
    const actualizado = await actualizarPerfil(payload)
    if (auth.user) {
      const empresaActualizada = {
        ...(auth.user.empresa ?? {}),
        ...payload,
        ...(actualizado?.empresa ?? {}),
      }
      auth.user = {
        ...auth.user,
        ...(actualizado ?? {}),
        empresa: empresaActualizada,
      }
      await saveUser(auth.user)
    }
    alert.value = { type: 'success', message: 'Datos de tu empresa actualizados correctamente.' }
  } catch (error) {
    alert.value = { type: 'error', message: getErrorMessage(error) }
  } finally {
    savingEmpresa.value = false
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
    </header>

    <AlertaMensaje v-if="alert" :type="alert.type" :message="alert.message" @close="alert = null" />

    <div class="perfil-grid">
      <section v-if="!esEmpresa" class="card" data-test="perfil-datos">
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
          <div v-if="esBodeguero || empresaCuentaNombre">
            <dt>Empresa</dt>
            <dd data-test="perfil-empresa-nombre">{{ empresaCuentaNombre || 'Sin empresa asociada' }}</dd>
          </div>
          <div v-if="esBodeguero || bodegaCuentaNombre">
            <dt>Bodega</dt>
            <dd data-test="perfil-bodega-nombre">{{ bodegaCuentaNombre || 'Sin bodega asignada' }}</dd>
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

      <section v-if="esEmpresa" class="card" data-test="perfil-empresa">
        <div class="empresa-head">
          <h2><Building2 :size="18" aria-hidden="true" /> Datos de mi empresa</h2>
          <EtiquetaEstado v-if="empresa?.estado" :estado="empresa.estado" />
        </div>

        <p v-if="!empresa" class="nota" data-test="perfil-empresa-vacia">
          Tu cuenta no tiene una empresa asociada.
        </p>

        <template v-else>
          <dl class="readonly-grid">
            <div>
              <dt>NIT</dt>
              <dd>{{ empresa.nit || '—' }}</dd>
            </div>
            <div>
              <dt>Fecha de registro</dt>
              <dd>{{ formatearFecha(empresa.fecha_registro) }}</dd>
            </div>
            <div v-if="empresa.total_bodegas != null || empresa.total_bodegueros != null" class="readonly-grid__full">
              <dt>Operación vinculada</dt>
              <dd>{{ empresa.total_bodegas ?? 0 }} bodegas · {{ empresa.total_bodegueros ?? 0 }} bodegueros</dd>
            </div>
          </dl>

          <div v-if="empresa.motivo_rechazo" class="rechazo-box" data-test="perfil-empresa-motivo">
            <strong>Motivo de rechazo / suspensión:</strong>
            <p>{{ empresa.motivo_rechazo }}</p>
          </div>

          <form class="form" data-test="perfil-empresa-form" @submit.prevent="guardarEmpresa">
            <label>
              Razón social *
              <input
                v-model="empresaForm.razon_social"
                data-test="empresa-razon-social"
                type="text"
                maxlength="100"
              />
              <small v-if="errorEmpresaRazon" class="field-error">{{ errorEmpresaRazon }}</small>
            </label>

            <label>
              Representante legal *
              <input
                v-model="empresaForm.representante"
                data-test="empresa-representante"
                type="text"
                maxlength="100"
              />
              <small v-if="errorEmpresaRepresentante" class="field-error">{{ errorEmpresaRepresentante }}</small>
            </label>

            <label>
              Correo de empresa *
              <input
                v-model="empresaForm.correo"
                data-test="empresa-correo"
                type="email"
                maxlength="100"
              />
              <small v-if="errorEmpresaCorreo" class="field-error">{{ errorEmpresaCorreo }}</small>
            </label>

            <label>
              Teléfono *
              <input
                :value="empresaForm.telefono"
                data-test="empresa-telefono"
                type="text"
                inputmode="numeric"
                maxlength="15"
                placeholder="Solo números (7 a 15)"
                @keydown="bloquearNoNumerico"
                @input="onEmpresaTelefonoInput"
              />
              <small v-if="errorEmpresaTelefono" class="field-error">{{ errorEmpresaTelefono }}</small>
            </label>

            <label>
              Dirección *
              <input
                v-model="empresaForm.direccion"
                data-test="empresa-direccion"
                type="text"
                maxlength="200"
              />
              <small v-if="errorEmpresaDireccion" class="field-error">{{ errorEmpresaDireccion }}</small>
            </label>

            <button
              type="submit"
              class="btn btn--primary"
              data-test="btn-guardar-empresa"
              :disabled="!puedeGuardarEmpresa"
            >
              {{ savingEmpresa ? 'Guardando...' : 'Guardar empresa' }}
            </button>
          </form>
        </template>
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
.perfil-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }
.card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; display: flex; flex-direction: column; gap: 16px; }
.empresa-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
h2 { margin: 0; font-size: 1.05rem; display: flex; align-items: center; gap: 8px; }
.readonly-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 0; padding-bottom: 12px; border-bottom: 1px solid #f3f4f6; }
.readonly-grid__full { grid-column: 1 / -1; }
dt { font-size: 0.78rem; color: #6b7280; }
dd { margin: 2px 0 0; font-weight: 600; word-break: break-word; }
.cap { text-transform: capitalize; }
.nota { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; border-radius: 8px; padding: 10px 12px; font-size: 0.85rem; margin: 0; }
.rechazo-box { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; border-radius: 8px; padding: 10px 12px; font-size: 0.85rem; }
.rechazo-box p { margin: 4px 0 0; }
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
