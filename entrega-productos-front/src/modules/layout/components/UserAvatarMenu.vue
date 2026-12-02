<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import * as vueRouter from 'vue-router'
import { Building2, ChevronDown, LogOut, User } from '@lucide/vue'
import { useAuthStore } from '../../auth/store/auth'

const auth = useAuthStore()
const router = typeof vueRouter.useRouter === 'function' ? vueRouter.useRouter() : null

const abierto = ref(false)
const menuRef = ref(null)

const ROLES_ETIQUETA = {
  admin: 'Administrador',
  empresa: 'Empresa',
  bodeguero: 'Bodeguero',
  cliente: 'Cliente',
}

const nombre = computed(() => auth.user?.nombre || auth.userName || 'Usuario')
const correo = computed(() => auth.user?.correo || '')
const rolEtiqueta = computed(() => ROLES_ETIQUETA[auth.role] || auth.role || 'Usuario')
const empresaNombre = computed(() => auth.user?.empresa?.razon_social || auth.empresaNombre || '')
const esEmpresa = computed(() => auth.role === 'empresa')

const iniciales = computed(() => {
  const partes = String(nombre.value).trim().split(/\s+/).filter(Boolean)
  if (partes.length >= 2) return `${partes[0][0]}${partes[1][0]}`.toUpperCase()
  return String(partes[0] || 'U').slice(0, 2).toUpperCase()
})

function toggle() {
  abierto.value = !abierto.value
}

function cerrar() {
  abierto.value = false
}

function alClickFuera(evento) {
  if (!abierto.value || !menuRef.value) return
  if (!menuRef.value.contains(evento.target)) cerrar()
}

function alTecla(evento) {
  if (evento.key === 'Escape' && abierto.value) cerrar()
}

async function irA(path) {
  cerrar()
  if (router) await router.push(path)
}

async function cerrarSesion() {
  cerrar()
  await auth.logout()
  if (router) await router.push('/login')
}

onMounted(() => {
  document.addEventListener('click', alClickFuera)
  document.addEventListener('keydown', alTecla)
})

onUnmounted(() => {
  document.removeEventListener('click', alClickFuera)
  document.removeEventListener('keydown', alTecla)
})
</script>

<template>
  <div ref="menuRef" class="avatar-menu" data-test="user-avatar-menu">
    <button
      type="button"
      class="avatar-trigger"
      data-test="avatar-trigger"
      :aria-expanded="String(abierto)"
      aria-haspopup="menu"
      @click="toggle"
    >
      <span class="avatar-circulo" aria-hidden="true">
        {{ iniciales }}
        <span class="avatar-dot"></span>
      </span>
      <span class="avatar-texto">
        <strong>{{ nombre }}</strong>
        <small>{{ rolEtiqueta }}</small>
      </span>
      <ChevronDown :size="16" class="avatar-chevron" :class="{ 'avatar-chevron--open': abierto }" aria-hidden="true" />
    </button>

    <Transition name="avatar-drop">
      <div v-if="abierto" class="avatar-dropdown" role="menu" data-test="avatar-dropdown">
        <header class="dropdown-head">
          <strong>{{ nombre }}</strong>
          <small v-if="correo" class="dropdown-correo">{{ correo }}</small>
          <div class="dropdown-badges">
            <span class="badge-rol">{{ rolEtiqueta }}</span>
            <span v-if="empresaNombre" class="badge-empresa" data-test="avatar-empresa-badge">
              {{ empresaNombre }}
            </span>
          </div>
        </header>

        <div class="dropdown-items">
          <button type="button" role="menuitem" class="dropdown-item" data-test="menu-mi-perfil" @click="irA('/perfil')">
            <User :size="16" aria-hidden="true" />
            <span>Mi perfil</span>
          </button>

          <button
            v-if="esEmpresa"
            type="button"
            role="menuitem"
            class="dropdown-item"
            data-test="menu-mi-empresa"
            @click="irA('/mi-empresa')"
          >
            <Building2 :size="16" aria-hidden="true" />
            <span>Mi empresa</span>
          </button>

          <hr class="dropdown-divider" />

          <button
            type="button"
            role="menuitem"
            class="dropdown-item dropdown-item--danger"
            data-test="menu-cerrar-sesion"
            @click="cerrarSesion"
          >
            <LogOut :size="16" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.avatar-menu {
  position: relative;
}
.avatar-trigger {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  border: 1px solid #e5e7eb;
  background: #fff;
  border-radius: 999px;
  padding: 4px 12px 4px 4px;
  cursor: pointer;
  color: #111827;
}
.avatar-trigger:hover {
  background: #f9fafb;
}
.avatar-circulo {
  position: relative;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--accent, #2563eb);
  color: #fff;
  font-weight: 700;
  font-size: 0.85rem;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.avatar-dot {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #22c55e;
  border: 2px solid #fff;
}
.avatar-texto {
  display: flex;
  flex-direction: column;
  text-align: left;
  line-height: 1.15;
}
.avatar-texto strong {
  font-size: 0.85rem;
  max-width: 140px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.avatar-texto small {
  font-size: 0.72rem;
  color: var(--accent, #2563eb);
  font-weight: 600;
}
.avatar-chevron {
  color: #6b7280;
  transition: transform 0.2s ease;
}
.avatar-chevron--open {
  transform: rotate(180deg);
}
.avatar-dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  width: 250px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 12px 28px rgb(0 0 0 / 12%);
  z-index: 40;
  overflow: hidden;
}
.dropdown-head {
  padding: 12px 14px;
  border-bottom: 1px solid #f3f4f6;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.dropdown-correo {
  color: #6b7280;
  font-size: 0.78rem;
  word-break: break-all;
}
.dropdown-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.badge-rol,
.badge-empresa {
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 0.72rem;
  font-weight: 600;
}
.badge-rol {
  background: #e0e7ff;
  color: #3730a3;
}
.badge-empresa {
  background: #ccfbf1;
  color: #115e59;
}
.dropdown-items {
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 0;
  background: transparent;
  padding: 9px 10px;
  border-radius: 8px;
  font: inherit;
  font-size: 0.88rem;
  color: #1f2937;
  cursor: pointer;
  text-align: left;
}
.dropdown-item:hover {
  background: #f3f4f6;
}
.dropdown-item--danger {
  color: #dc2626;
}
.dropdown-item--danger:hover {
  background: #fef2f2;
}
.dropdown-divider {
  border: 0;
  border-top: 1px solid #f3f4f6;
  margin: 4px 0;
}
.avatar-drop-enter-active,
.avatar-drop-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.avatar-drop-enter-from,
.avatar-drop-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
@media (max-width: 640px) {
  .avatar-trigger {
    padding: 3px;
    border-color: transparent;
  }
  .avatar-texto,
  .avatar-chevron {
    display: none;
  }
}
</style>
