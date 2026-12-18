<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Eye, EyeOff } from '@lucide/vue'
import InputNativo from '../../../shared/ui/InputNativo.vue'
import { MOCK_ACCOUNTS } from '../../../shared/api/datosDemo'
import { MENSAJE_SESION_VENCIDA } from '../config/avisoSesion'
import { useInicioSesion } from '../composables/useInicioSesion'

const verClave = ref(false)

const {
  isMockMode,
  logoUrl,
  avisoSesionVencida,
  credentials,
  touched,
  errores,
  puedeEnviar,
  error,
  loading,
  avisoBoton,
  mostrarError,
  submit,
  usarCuenta,
} = useInicioSesion()
</script>

<template>
  <main class="login-page">
    <form class="login-card" @submit.prevent="submit">
      <img :src="logoUrl" alt="Logo de Entrega de Productos" class="login-card__logo" />
      <h1>Iniciar sesión</h1>
      <p class="subtitle">Entrega de Productos</p>

      <div
        v-if="avisoSesionVencida"
        data-test="sesion-vencida"
        class="aviso-sesion"
        role="status"
        aria-live="polite"
      >
        <span>{{ MENSAJE_SESION_VENCIDA }}</span>
        <button
          type="button"
          class="aviso-sesion__cerrar"
          aria-label="Cerrar aviso de sesión vencida"
          @click="avisoSesionVencida = false"
        >
          ×
        </button>
      </div>

      <label class="field" for="login-correo">
        <span class="field__label">
          Correo o número de documento <span class="required">*</span>
        </span>
        <InputNativo
          id="login-correo"
          data-test="correo"
          :model-value="credentials.correo"
          type="text"
          autocomplete="username"
          placeholder="nombre@correo.com o documento"
          :aria-invalid="mostrarError('correo')"
          :aria-describedby="mostrarError('correo') ? 'error-correo' : undefined"
          @update:model-value="credentials.correo = $event"
          @blur="touched.correo = true"
        />
        <span v-if="mostrarError('correo')" id="error-correo" class="field-error">
          {{ errores.correo }}
        </span>
      </label>

      <label class="field" for="login-contrasena">
        <span class="field__label">
          Contraseña <span class="required">*</span>
        </span>
        <div class="pass-wrap">
          <InputNativo
            id="login-contrasena"
            data-test="clave"
            :model-value="credentials.contrasena"
            :type="verClave ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="Mínimo 8 caracteres"
            :aria-invalid="mostrarError('contrasena')"
            :aria-describedby="mostrarError('contrasena') ? 'error-contrasena' : undefined"
            @update:model-value="credentials.contrasena = $event"
            @blur="touched.contrasena = true"
          />
          <button
            type="button"
            class="eye-btn"
            aria-label="Mostrar u ocultar contraseña"
            @click="verClave = !verClave"
          >
            <EyeOff v-if="verClave" :size="16" aria-hidden="true" />
            <Eye v-else :size="16" aria-hidden="true" />
          </button>
        </div>
        <span v-if="mostrarError('contrasena')" id="error-contrasena" class="field-error">
          {{ errores.contrasena }}
        </span>
      </label>

      <div v-if="error" class="error" role="alert">{{ error }}</div>

      <button
        type="submit"
        data-test="ingresar"
        class="btn btn--primary"
        :disabled="!puedeEnviar"
        :title="avisoBoton || undefined"
      >
        {{ loading ? 'Ingresando...' : 'Ingresar' }}
      </button>

      <p v-if="!puedeEnviar && !loading" class="hint hint--button">{{ avisoBoton }}</p>

      <p v-if="isMockMode && !loading" class="hint">
        Modo demo activo: elige un rol o escribe cualquier correo.
      </p>

      <div v-if="isMockMode && !loading" class="demo-accounts">
        <button
          v-for="cuenta in MOCK_ACCOUNTS"
          :key="cuenta.correo"
          type="button"
          data-test="cuenta"
          class="demo-accounts__btn"
          @click="usarCuenta(cuenta)"
        >
          {{ cuenta.pista }}
        </button>
      </div>

      <p class="register-link">
        ¿No tienes cuenta?
        <RouterLink :to="{ name: 'register' }">Regístrate aquí</RouterLink>
      </p>
    </form>
  </main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 16px;
  background:
    radial-gradient(1100px 560px at 85% -10%, rgb(79 70 229 / 0.45) 0%, transparent 60%),
    radial-gradient(900px 520px at -10% 110%, rgb(14 116 144 / 0.35) 0%, transparent 55%),
    linear-gradient(160deg, #0b1220, #111c34 55%, #0f172a);
}

.login-card {
  width: 100%;
  max-width: 400px;
  background: rgb(15 23 42 / 0.88);
  border: 1px solid rgb(148 163 184 / 0.25);
  color: #e2e8f0;
  border-radius: 18px;
  padding: 32px;
  box-shadow: 0 24px 60px rgb(0 0 0 / 45%);
  display: flex;
  flex-direction: column;
  gap: 14px;
  backdrop-filter: blur(10px);
}

.login-card__logo {
  width: 72px;
  height: 72px;
  object-fit: contain;
  display: block;
  margin: 0 auto;
  filter: drop-shadow(0 6px 14px rgb(0 0 0 / 45%));
}

h1 {
  margin: 0;
  text-align: center;
  font-size: 1.5rem;
  color: #f8fafc;
}

.subtitle {
  margin: -8px 0 8px;
  text-align: center;
  color: #94a3b8;
  font-size: 0.9rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field__label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #cbd5e1;
}

/* InputNativo pinta un input HTML en navegador: se estiliza acá. */
.field input {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #334155;
  background: #1e293b;
  color: #f1f5f9;
  border-radius: 8px;
  padding: 10px 12px;
  font: inherit;
}

.field input::placeholder {
  color: #64748b;
}

.field input:focus {
  outline: none;
  border-color: #818cf8;
  box-shadow: 0 0 0 3px rgb(99 102 241 / 25%);
}

.field input[aria-invalid='true'] {
  border-color: #f87171;
  background: rgb(127 29 29 / 35%);
}

.required {
  color: #f87171;
}

.field-error {
  color: #fca5a5;
  font-size: 0.78rem;
  font-weight: 500;
}

.btn {
  width: 100%;
  border: 1px solid #475569;
  background: #1e293b;
  color: #e2e8f0;
  border-radius: 8px;
  padding: 11px 14px;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.btn--primary {
  background: #6366f1;
  border-color: #6366f1;
  color: #fff;
}

.btn--primary:hover:not(:disabled) {
  background: #4f46e5;
  border-color: #4f46e5;
}

.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.aviso-sesion {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  background: rgb(120 53 15 / 45%);
  border: 1px solid rgb(251 191 36 / 45%);
  color: #fde68a;
  border-radius: 8px;
  padding: 10px;
  font-size: 0.85rem;
}

.aviso-sesion__cerrar {
  margin-left: auto;
  background: transparent;
  border: 0;
  color: inherit;
  font-size: 1.1rem;
  line-height: 1;
  padding: 0 2px;
  cursor: pointer;
}

.error {
  background: rgb(127 29 29 / 45%);
  color: #fecaca;
  border: 1px solid rgb(248 113 113 / 45%);
  border-radius: 8px;
  padding: 10px;
  font-size: 0.85rem;
}

.hint {
  margin: 0;
  text-align: center;
  color: #94a3b8;
  font-size: 0.75rem;
}

.hint--button {
  color: #fbbf24;
}

.demo-accounts {
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}

.demo-accounts__btn {
  background: transparent;
  color: #a5b4fc;
  border: 1px solid #475569;
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 0.8rem;
  cursor: pointer;
}

.demo-accounts__btn:hover {
  background: rgb(99 102 241 / 15%);
  border-color: #818cf8;
}

.register-link {
  margin: 4px 0 0;
  text-align: center;
  color: #94a3b8;
  font-size: 0.85rem;
}

.register-link a {
  color: #a5b4fc;
  font-weight: 600;
}

.pass-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.pass-wrap :deep(input) {
  padding-right: 38px;
}

.eye-btn {
  position: absolute;
  right: 10px;
  border: 0;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  display: grid;
  place-items: center;
  padding: 4px;
}

@media (max-width: 480px) {
  .login-card {
    padding: 22px 18px;
  }

  .login-card__logo {
    width: 60px;
    height: 60px;
  }
}
</style>
