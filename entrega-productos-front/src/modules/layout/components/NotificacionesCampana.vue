<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import * as vueRouter from 'vue-router'
import { Bell, CheckCheck } from '@lucide/vue'
import { useAuthStore } from '../../autenticacion/store/autenticacionStore'
import { notificacionesPorRol } from '../../../shared/api/datosDemo'

const auth = useAuthStore()
const router = typeof vueRouter.useRouter === 'function' ? vueRouter.useRouter() : null

const abierto = ref(false)
const panelRef = ref(null)

function claveStorage() {
  const id = auth.user?.id ?? auth.user?.correo ?? auth.role ?? 'anon'
  return `notif_leidas_${id}`
}

function cargarLeidas() {
  try {
    const raw = localStorage.getItem(claveStorage())
    const parsed = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed : [])
  } catch {
    return new Set()
  }
}

function guardarLeidas(set) {
  try {
    localStorage.setItem(claveStorage(), JSON.stringify([...set]))
  } catch {
    // Si localStorage no está disponible o lleno, continuamos sin romper la UI.
  }
}

const leidas = ref(cargarLeidas())

const notificaciones = computed(() => notificacionesPorRol(auth.role))

watch(
  () => [auth.user?.id, auth.role],
  () => {
    leidas.value = cargarLeidas()
    abierto.value = false
  },
)

const sinLeer = computed(
  () => notificaciones.value.filter((item) => !leidas.value.has(item.id)).length,
)

function toggle() {
  abierto.value = !abierto.value
}

function cerrar() {
  abierto.value = false
}

function marcarTodasLeidas() {
  const next = new Set(notificaciones.value.map((item) => item.id))
  leidas.value = next
  guardarLeidas(next)
}

async function abrirNotificacion(item) {
  const next = new Set(leidas.value)
  next.add(item.id)
  leidas.value = next
  guardarLeidas(next)
  cerrar()
  if (router && item.to) await router.push(item.to)
}

function alClickFuera(evento) {
  if (!abierto.value || !panelRef.value) return
  if (!panelRef.value.contains(evento.target)) cerrar()
}

function alTecla(evento) {
  if (evento.key === 'Escape' && abierto.value) cerrar()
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
  <div ref="panelRef" class="notif-wrap" data-test="notificaciones-campana">
    <button
      type="button"
      class="notif-trigger"
      data-test="notif-trigger"
      :aria-expanded="String(abierto)"
      aria-haspopup="menu"
      aria-label="Notificaciones"
      @click="toggle"
    >
      <Bell :size="18" aria-hidden="true" />
      <span v-if="sinLeer > 0" class="notif-badge" data-test="notif-badge">
        {{ sinLeer }}
      </span>
    </button>

    <Transition name="notif-drop">
      <div v-if="abierto" class="notif-dropdown" role="menu" data-test="notif-dropdown">
        <header class="notif-head">
          <strong>Notificaciones</strong>
          <button
            v-if="sinLeer > 0"
            type="button"
            class="notif-marcar"
            data-test="notif-marcar-todas"
            @click="marcarTodasLeidas"
          >
            <CheckCheck :size="14" aria-hidden="true" />
            <span>Marcar leídas</span>
          </button>
        </header>

        <ul v-if="notificaciones.length" class="notif-lista">
          <li v-for="item in notificaciones" :key="item.id">
            <button
              type="button"
              role="menuitem"
              class="notif-item"
              :class="{ 'notif-item--leida': leidas.has(item.id) }"
              :data-test="`notif-item-${item.id}`"
              @click="abrirNotificacion(item)"
            >
              <strong>{{ item.titulo }}</strong>
              <small>{{ item.detalle }}</small>
            </button>
          </li>
        </ul>
        <p v-else class="notif-vacio">No tienes notificaciones pendientes.</p>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.notif-wrap {
  position: relative;
}
.notif-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: 1px solid #e5e7eb;
  background: #fff;
  border-radius: 999px;
  color: #374151;
  cursor: pointer;
}
.notif-trigger:hover {
  background: #f9fafb;
}
.notif-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #dc2626;
  color: #fff;
  font-size: 0.7rem;
  font-weight: 700;
  display: grid;
  place-items: center;
}
.notif-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 300px;
  max-width: calc(100vw - 24px);
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  box-shadow: 0 12px 28px rgb(15 23 42 / 14%);
  z-index: 40;
  overflow: hidden;
}
.notif-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  border-bottom: 1px solid #f3f4f6;
  font-size: 0.9rem;
}
.notif-marcar {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 0;
  background: transparent;
  color: var(--accent, #2563eb);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}
.notif-lista {
  list-style: none;
  margin: 0;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 280px;
  overflow-y: auto;
}
.notif-item {
  width: 100%;
  text-align: left;
  border: 0;
  background: #eff6ff;
  border-radius: 8px;
  padding: 9px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  cursor: pointer;
}
.notif-item--leida {
  background: #f9fafb;
  opacity: 0.75;
}
.notif-item strong {
  font-size: 0.84rem;
  color: #111827;
}
.notif-item small {
  font-size: 0.76rem;
  color: #6b7280;
}
.notif-vacio {
  margin: 0;
  padding: 16px;
  text-align: center;
  color: #6b7280;
  font-size: 0.84rem;
}
.notif-drop-enter-active,
.notif-drop-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.notif-drop-enter-from,
.notif-drop-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
