import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { h } from 'vue'

const api = vi.hoisted(() => ({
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

vi.mock('../src/modules/facturas/api/facturasApi', async () => {
  const actual = await vi.importActual('../src/modules/facturas/api/facturasApi')
  return { ...actual, default: api }
})
vi.mock('../src/modules/gestion/api/usuariosApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('../src/modules/gestion/api/bodegasApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('../src/modules/gestion/api/tiposApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('../src/shared/api/clienteHttp', () => ({
  default: {},
  getErrorMessage: vi.fn((error) => error?.message || 'Error'),
  isDuplicateError: vi.fn(() => false),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))

import TablaDatos from '../src/shared/ui/TablaDatos.vue'
import LayoutPrincipal from '../src/modules/layout/layouts/LayoutPrincipal.vue'
import FacturasView from '../src/modules/facturas/views/FacturasView.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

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

const layoutOptions = {
  components: { RouterLink: RouterLinkStub, RouterView: RouterViewStub },
}

const filas = [
  { id: 1, numero: 'FE-0001', estado: 'emitida', cliente_nombre: 'Juan Pérez', total: 100 },
  { id: 2, numero: 'FE-0002', estado: 'entregada', cliente_nombre: 'Juan Pérez', total: 200 },
]

const login = (role) => useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: role })

const mountFacturas = async (role) => {
  login(role)
  const wrapper = mount(FacturasView)
  await flushPromises()
  return wrapper
}

describe('Test 26 — Iconos en acciones y color por rol', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    api.list.mockResolvedValue({ data: filas, total: filas.length, page: 1, limit: 10 })
    api.get.mockImplementation((id) => ({
      ...(filas.find((f) => f.id === Number(id)) ?? filas[0]),
      detalle: [],
      totales: { total: 0 },
    }))
  })

  it('TablaDatos muestra iconos SVG y sigue emitiendo los mismos eventos', async () => {
    const wrapper = mount(TablaDatos, {
      props: {
        columns: [{ key: 'nombre', label: 'Nombre' }],
        rows: [{ id: 1, nombre: 'Alimentos' }],
        total: 1,
      },
    })

    // Eliminar y desactivar ya no están en la fila: viven en el modal de edición.
    for (const test of ['create', 'edit', 'prev', 'next']) {
      expect(wrapper.find(`[data-test="${test}"] svg`).exists()).toBe(true)
    }
    expect(wrapper.find('[data-test="delete"]').exists()).toBe(false)

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="edit"]').trigger('click')

    expect(wrapper.emitted('create')).toHaveLength(1)
    expect(wrapper.emitted('edit')[0][0]).toMatchObject({ id: 1 })
  })

  it('el layout marca el rol para aplicar su color de acento', () => {
    for (const role of ['admin', 'bodeguero', 'cliente']) {
      login(role)
      const wrapper = mount(LayoutPrincipal, { global: layoutOptions })

      expect(wrapper.find('.layout').attributes('data-role')).toBe(role)
    }
  })

  it('las acciones de factura llevan iconos según el permiso del rol', async () => {
    const admin = await mountFacturas('admin')
    const emitida = admin.findAll('tbody tr')[0]

    // Admin solo consulta y descarga PDF desde el modal; no crea ni opera entregas.
    expect(emitida.find('[data-test="ver"] svg').exists()).toBe(true)
    expect(emitida.find('[data-test="pdf"]').exists()).toBe(false)
    expect(emitida.find('[data-test="entregar"]').exists()).toBe(false)

    await emitida.find('[data-test="ver"]').trigger('click')
    await flushPromises()
    expect(admin.find('[data-test="detail-pdf"] svg').exists()).toBe(true)
    for (const test of ['detail-entregar', 'detail-editar', 'detail-eliminar']) {
      expect(admin.find(`[data-test="${test}"]`).exists()).toBe(false)
    }

    const bodeguero = await mountFacturas('bodeguero')
    const pendiente = bodeguero.findAll('tbody tr')[1]
    await pendiente.find('[data-test="ver"]').trigger('click')
    await flushPromises()

    expect(bodeguero.find('[data-test="detail-aceptar"] svg').exists()).toBe(true)
    expect(bodeguero.find('[data-test="detail-rechazar"] svg').exists()).toBe(true)
    expect(bodeguero.find('[data-test="detail-entregar"]').exists()).toBe(false)
  })
})
