import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

vi.mock('../src/modules/gestion/api/tiposApi', () => ({ default: api }))

import TablaDatos from '../src/shared/ui/TablaDatos.vue'
import TiposView from '../src/modules/gestion/views/TiposView.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

const columns = [{ key: 'nombre', label: 'Nombre' }]
const rows = [{ id: 1, nombre: 'Alimentos' }]

describe('Test 17 — Botones según permiso', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    api.list.mockResolvedValue({ data: rows, total: 1, page: 1, limit: 10 })
  })

  it('TablaDatos oculta Crear/Editar sin permiso y nunca muestra eliminar en la tabla', () => {
    const wrapper = mount(TablaDatos, {
      props: { columns, rows, canCreate: false, canEdit: false, canDelete: true },
    })

    expect(wrapper.find('[data-test="create"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="edit"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="delete"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Alimentos')
  })

  it('TablaDatos muestra los botones por defecto, sin eliminar fuera del modal', () => {
    const wrapper = mount(TablaDatos, { props: { columns, rows } })

    expect(wrapper.find('[data-test="create"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="edit"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="delete"]').exists()).toBe(false)
  })

  it('el bodeguero gestiona sus productos en Tipos', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Luis', rol: 'bodeguero' })

    const wrapper = mount(TiposView)
    await flushPromises()

    expect(wrapper.text()).toContain('Alimentos')
    expect(wrapper.find('[data-test="create"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="edit"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="toggle-estado"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="delete"]').exists()).toBe(false)

    // Eliminar vive dentro del modal de edición; desactivar está en la tabla.
    await wrapper.find('[data-test="edit"]').trigger('click')
    expect(wrapper.find('[data-test="modal-delete"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="modal-toggle-estado"]').exists()).toBe(false)
  })

  it('el admin sí ve los botones en Tipos', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })

    const wrapper = mount(TiposView)
    await flushPromises()

    expect(wrapper.find('[data-test="create"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="edit"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="delete"]').exists()).toBe(false)

    await wrapper.find('[data-test="edit"]').trigger('click')
    expect(wrapper.find('[data-test="modal-delete"]').exists()).toBe(true)
  })
})
