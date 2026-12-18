import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { readFileSync } from 'node:fs'
import { h } from 'vue'

const { push } = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

import LayoutPrincipal from '../src/modules/layout/layouts/LayoutPrincipal.vue'
import MenuLateral from '../src/modules/layout/components/MenuLateral.vue'
import BarraSuperior from '../src/modules/layout/components/BarraSuperior.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')

const RouterLinkStub = {
  props: ['to'],
  setup(props, { slots }) {
    return () => h('a', { href: props.to }, slots.default?.())
  },
}

const RouterViewStub = {
  setup(_, { slots }) {
    return () => h('div', slots.default?.({ Component: h('p', 'Contenido de prueba') }))
  },
}

const mountLayout = () =>
  mount(LayoutPrincipal, {
    global: { components: { RouterLink: RouterLinkStub, RouterView: RouterViewStub } },
  })

describe('Test 53 — LayoutPrincipal modular: sidebar y barra superior', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    push.mockClear()
  })

  it('el layout solo coordina y deja el markup en las dos piezas', () => {
    const vista = leer('../src/modules/layout/layouts/LayoutPrincipal.vue')

    expect(vista).toContain('MenuLateral')
    expect(vista).toContain('BarraSuperior')
    expect(vista).not.toContain('data-test="sidebar"')
    expect(vista).not.toContain('data-test="menu-toggle"')
    expect(vista.split('\n').length).toBeLessThan(150)
  })

  it('MenuLateral conserva el drawer, el fondo y la accesibilidad', () => {
    const codigo = leer('../src/modules/layout/components/MenuLateral.vue')

    for (const test of ['sidebar-backdrop', 'sidebar', 'cerrar-menu']) {
      expect(codigo).toContain(`data-test="${test}"`)
    }
    expect(codigo).toContain('id="menu-principal"')
    expect(codigo).toContain('useAccesibilidadModal')
    expect(codigo).toContain('@media (max-width: 1024px)')
    expect(codigo).toContain('transform: translateX(-100%)')
    expect(codigo).toContain('.sidebar--abierto')
  })

  it('BarraSuperior conserva el botón hamburguesa y el menú de avatar', () => {
    const codigo = leer('../src/modules/layout/components/BarraSuperior.vue')

    expect(codigo).toContain('data-test="menu-toggle"')
    expect(codigo).toContain('aria-controls="menu-principal"')
    expect(codigo).toContain('MenuUsuario')
    expect(codigo).toContain('menu-toggle__texto')
    expect(codigo).toContain('@media (max-width: 768px)')
  })

  it('las piezas siguen respondiendo al abrir, elegir, Escape y salir', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mountLayout()

    expect(wrapper.findComponent(MenuLateral).exists()).toBe(true)
    expect(wrapper.findComponent(BarraSuperior).exists()).toBe(true)

    const toggle = wrapper.find('[data-test="menu-toggle"]')
    await toggle.trigger('click')
    await flushPromises()

    expect(toggle.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('[data-test="sidebar"]').classes()).toContain('sidebar--abierto')
    expect(wrapper.find('[data-test="sidebar-backdrop"]').exists()).toBe(true)

    await wrapper.findAll('.menu__item')[0].trigger('click')
    await flushPromises()
    expect(toggle.attributes('aria-expanded')).toBe('false')

    await toggle.trigger('click')
    await flushPromises()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(toggle.attributes('aria-expanded')).toBe('false')

    await wrapper.find('[data-test="avatar-trigger"]').trigger('click')
    await wrapper.find('[data-test="menu-cerrar-sesion"]').trigger('click')
    await flushPromises()
    expect(push).toHaveBeenCalledWith('/login')
  })
})
