import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const tipos = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

const facturas = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  entregar: vi.fn(),
  aceptar: vi.fn(),
  rechazar: vi.fn(),
  recibir: vi.fn(),
  descargarPdf: vi.fn(),
}))

vi.mock('../src/modules/gestion/api/tiposApi', () => ({ default: tipos }))
vi.mock('../src/modules/facturas/api/facturasApi', async () => {
  const actual = await vi.importActual('../src/modules/facturas/api/facturasApi')
  return { ...actual, default: facturas }
})
vi.mock('../src/modules/gestion/api/usuariosApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('../src/modules/gestion/api/bodegasApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('../src/shared/api/clienteHttp', () => ({
  default: {},
  getErrorMessage: vi.fn((error) => error?.message || 'Error'),
  isDuplicateError: vi.fn(() => false),
}))

import { hasPermission } from '../src/shared/config/reglasPermisos'
import TiposView from '../src/modules/gestion/views/TiposView.vue'
import FacturasView from '../src/modules/facturas/views/FacturasView.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

describe('Test 34 — Permisos reales del bodeguero', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    tipos.list.mockResolvedValue({ data: [{ id: 1, nombre: 'pap' }], total: 1, page: 1, limit: 10 })
    facturas.list.mockResolvedValue({ data: [], total: 0, page: 1, limit: 10 })
  })

  it('el bodeguero gestiona Tipos, pero no accede a Bodegas ni Usuarios', () => {
    for (const action of ['view', 'create', 'edit', 'delete']) {
      expect(hasPermission('bodeguero', 'tipos', action)).toBe(true)
      expect(hasPermission('bodeguero', 'bodegas', action)).toBe(false)
    }
    expect(hasPermission('bodeguero', 'usuarios', 'view')).toBe(false)
    expect(hasPermission('bodeguero', 'usuarios', 'create')).toBe(false)
    expect(hasPermission('bodeguero', 'roles', 'view')).toBe(false)
    expect(hasPermission('bodeguero', 'permisos', 'view')).toBe(false)
  })

  it('el bodeguero ve Crear y Editar en el listado de Tipos y elimina desde el modal', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Luis', rol: 'bodeguero' })

    const wrapper = mount(TiposView)
    await flushPromises()

    expect(wrapper.text()).toContain('pap')
    expect(wrapper.find('[data-test="create"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="edit"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="delete"]').exists()).toBe(false)

    await wrapper.find('[data-test="edit"]').trigger('click')
    expect(wrapper.find('[data-test="modal-delete"]').exists()).toBe(true)
  })

  it('el bodeguero pide solo las facturas de su bodega', async () => {
    useAuthStore().saveSession('token-123', {
      nombre: 'Luis',
      rol: 'bodeguero',
      bodega_id: 5,
    })

    mount(FacturasView)
    await flushPromises()

    expect(facturas.list).toHaveBeenCalledWith(
      expect.objectContaining({ bodega_id: 5, q: '', page: 1, limit: 10 }),
    )
  })

  it('ni el admin ni el cliente envían bodega_id en el listado', async () => {
    for (const rol of ['admin', 'cliente']) {
      vi.clearAllMocks()
      facturas.list.mockResolvedValue({ data: [], total: 0, page: 1, limit: 10 })
      localStorage.clear()
      setActivePinia(createPinia())
      useAuthStore().saveSession('token-123', { nombre: 'Ana', rol, bodega_id: 5 })

      mount(FacturasView)
      await flushPromises()

      const params = facturas.list.mock.calls[0][0]
      expect(params).not.toHaveProperty('bodega_id')
    }
  })
})
