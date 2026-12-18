import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const pushMock = vi.hoisted(() => vi.fn())

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ push: pushMock }),
  }
})

import NotificacionesCampana from '../src/modules/layout/components/NotificacionesCampana.vue'
import BarraSuperior from '../src/modules/layout/components/BarraSuperior.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

describe('NotificacionesCampana en BarraSuperior', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('muestra badge numérico según el rol, abre el panel y cierra con Escape o al marcar leídas', async () => {
    useAuthStore().saveSession('tok', { nombre: 'Ana', correo: 'ana@entrega.com', rol: 'admin' })
    const wrapper = mount(BarraSuperior)

    expect(wrapper.findComponent(NotificacionesCampana).exists()).toBe(true)
    expect(wrapper.find('[data-test="notif-badge"]').text()).toBe('2')
    expect(wrapper.find('[data-test="notif-dropdown"]').exists()).toBe(false)

    await wrapper.find('[data-test="notif-trigger"]').trigger('click')
    expect(wrapper.find('[data-test="notif-dropdown"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Empresa pendiente de aprobación')

    await wrapper.find('[data-test="notif-marcar-todas"]').trigger('click')
    expect(wrapper.find('[data-test="notif-badge"]').exists()).toBe(false)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-test="notif-dropdown"]').exists()).toBe(false)
  })

  it('cambia alertas por rol y navega al hacer clic en una notificación', async () => {
    useAuthStore().saveSession('tok', { nombre: 'Juan', correo: 'juan@cliente.com', rol: 'cliente' })
    const wrapper = mount(NotificacionesCampana)

    expect(wrapper.find('[data-test="notif-badge"]').text()).toBe('1')
    await wrapper.find('[data-test="notif-trigger"]').trigger('click')
    await wrapper.find('[data-test="notif-item-cli-1"]').trigger('click')

    expect(pushMock).toHaveBeenCalledWith('/facturas')
    expect(wrapper.find('[data-test="notif-dropdown"]').exists()).toBe(false)
  })

  it('persiste las notificaciones leídas tras recargar o remontar', async () => {
    useAuthStore().saveSession('tok', { id: 1, nombre: 'Ana', rol: 'admin' })
    const primero = mount(NotificacionesCampana)
    expect(primero.find('[data-test="notif-badge"]').text()).toBe('2')

    await primero.find('[data-test="notif-trigger"]').trigger('click')
    await primero.find('[data-test="notif-marcar-todas"]').trigger('click')
    expect(primero.find('[data-test="notif-badge"]').exists()).toBe(false)
    primero.unmount()

    const recargado = mount(NotificacionesCampana)
    expect(recargado.find('[data-test="notif-badge"]').exists()).toBe(false)
  })
})
