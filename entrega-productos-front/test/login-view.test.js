import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { push } = vi.hoisted(() => ({ push: vi.fn() }))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push }),
  RouterLink: {
    props: ['to'],
    setup(_, { slots }) {
      return () => slots.default?.()
    },
  },
}))

import InicioSesionView from '../src/modules/autenticacion/views/InicioSesionView.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

describe('Test 7 — InicioSesionView', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    push.mockClear()
  })

  it('muestra el formulario, el logo y el aviso de modo demo', () => {
    const wrapper = mount(InicioSesionView)

    expect(wrapper.find('h1').text()).toBe('Iniciar sesión')
    expect(wrapper.find('img').attributes('alt')).toBe('Logo de Entrega de Productos')
    expect(wrapper.find('[data-test="correo"]').exists()).toBe(true)
    expect(wrapper.find('input[type="password"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Modo demo activo')
  })

  it('valida campos vacíos sin iniciar sesión', async () => {
    const wrapper = mount(InicioSesionView)

    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('.error').text()).toBe('Ingresa correo y contraseña.')
    expect(push).not.toHaveBeenCalled()
    expect(useAuthStore().isAuthenticated).toBe(false)
  })

  it('hace login demo con credenciales válidas y redirige al inicio', async () => {
    const wrapper = mount(InicioSesionView)

    await wrapper.find('[data-test="correo"]').setValue('admin@entrega.com')
    await wrapper.find('input[type="password"]').setValue('Admin123*')
    await wrapper.find('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 350))
    await flushPromises()

    expect(useAuthStore().isAuthenticated).toBe(true)
    expect(push).toHaveBeenCalledWith('/')
  })

  it('permite iniciar sesión ingresando un número de documento', async () => {
    const wrapper = mount(InicioSesionView)

    await wrapper.find('[data-test="correo"]').setValue('1020304050')
    await wrapper.find('input[type="password"]').setValue('Bodega123*')
    await wrapper.find('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 350))
    await flushPromises()

    expect(useAuthStore().isAuthenticated).toBe(true)
    expect(push).toHaveBeenCalledWith('/')
  })
})
