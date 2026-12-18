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

import EtiquetaEstado from '../src/shared/ui/EtiquetaEstado.vue'
import TablaDatos from '../src/shared/ui/TablaDatos.vue'
import FacturaDetalleContenido from '../src/modules/facturas/components/FacturaDetalleContenido.vue'
import FacturasView from '../src/modules/facturas/views/FacturasView.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

const ESTADOS = ['emitida', 'pendiente', 'firmada', 'rechazada', 'recibida']

describe('Test 27 — Badge de estado con color', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('EtiquetaEstado pinta los cinco estados del contrato', () => {
    for (const estado of ESTADOS) {
      const wrapper = mount(EtiquetaEstado, {
        props: { estado },
        attrs: { 'data-test': `status-${estado}` },
      })
      const badge = wrapper.find(`[data-test="status-${estado}"]`)

      expect(badge.classes()).toContain('status-badge')
      expect(badge.classes()).toContain(`status-badge--${estado}`)
      expect(badge.text()).toBe(estado)
    }
    const compat = mount(EtiquetaEstado, { props: { estado: 'entregada' } })
    expect(compat.classes()).toContain('status-badge--pendiente')
    expect(compat.text()).toBe('pendiente')
  })

  it('TablaDatos permite personalizar una celda con el slot cell-estado', () => {
    const wrapper = mount(TablaDatos, {
      props: {
        columns: [{ key: 'estado', label: 'Estado' }],
        rows: [{ id: 1, estado: 'entregada' }],
        total: 1,
      },
      slots: {
        'cell-estado': ({ value }) => h(EtiquetaEstado, { estado: value, 'data-test': `status-${value}` }),
      },
    })

    expect(wrapper.find('[data-test="status-entregada"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('pendiente')
  })

  it('el listado de facturas usa el badge en cada fila', async () => {
    const estadosFacturas = ['pendiente', 'completada', 'rechazada']
    api.list.mockResolvedValue({
      data: estadosFacturas.map((estado, index) => ({ id: index + 1, estado, numero: `FE-${index + 1}` })),
      total: estadosFacturas.length,
      page: 1,
      limit: 10,
    })
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })

    const wrapper = mount(FacturasView)
    await flushPromises()

    const etiquetas = {
      pendiente: 'Pendiente',
      completada: 'Completada',
      rechazada: 'Rechazada',
    }
    for (const estado of estadosFacturas) {
      const badge = wrapper.find(`tbody .status-badge--${estado}`)
      expect(badge.exists()).toBe(true)
      expect(badge.text()).toBe(etiquetas[estado])
    }
  })

  it('el detalle mantiene su data-test y usa el mismo badge', () => {
    const factura = {
      numero: 'FE-0001',
      estado: 'rechazada',
      fecha_emision: '2026-11-18',
      emisor: {},
      adquiriente: {},
      bodega: {},
      totales: {},
      detalle: [],
      trazabilidad: {},
      validacion_electronica: {},
      software: {},
    }

    const wrapper = mount(FacturaDetalleContenido, { props: { factura } })
    const badge = wrapper.find('[data-test="detail-estado"]')

    expect(badge.classes()).toContain('status-badge--rechazada')
    expect(badge.text()).toBe('Rechazada')
  })
})
