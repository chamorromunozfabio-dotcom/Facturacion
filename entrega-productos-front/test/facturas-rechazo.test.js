import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  buscarClientes: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  entregar: vi.fn(),
  aceptar: vi.fn(),
  rechazar: vi.fn(),
  recibir: vi.fn(),
  descargarPdf: vi.fn(),
}))

vi.mock('../src/modules/facturas/api/facturasApi', () => ({ default: api }))
vi.mock('../src/modules/catalogos/api/bodegasApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('../src/modules/catalogos/api/tiposApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('../src/modules/empresas/api/empresasApi', () => ({
  default: { listActivas: vi.fn().mockResolvedValue({ data: [] }) },
}))

import FacturasView from '../src/modules/facturas/views/FacturasView.vue'
import FacturaDetalleContenido from '../src/modules/facturas/components/FacturaDetalleContenido.vue'
import StatusBadge from '../src/shared/ui/StatusBadge.vue'
import { useAuthStore } from '../src/modules/auth/store/authStore'

const filas = [
  { id: 1, numero: 'FE-0001', empresa_nombre: 'Andina S.A.S.', cliente_nombre: 'Juan Pérez', estado: 'emitida', total: 10000 },
  { id: 2, numero: 'FE-0002', empresa_nombre: 'Andina S.A.S.', cliente_nombre: 'Juan Pérez', estado: 'entregada', total: 20000 },
  { id: 3, numero: 'FE-0003', empresa_nombre: 'Andina S.A.S.', cliente_nombre: 'Juan Pérez', estado: 'firmada', total: 30000 },
  { id: 4, numero: 'FE-0004', empresa_nombre: 'Andina S.A.S.', cliente_nombre: 'Juan Pérez', estado: 'rechazada', total: 40000 },
  { id: 5, numero: 'FE-0005', empresa_nombre: 'Andina S.A.S.', cliente_nombre: 'Juan Pérez', estado: 'recibida', total: 50000 },
]

describe('Test 71 — Facturas: inmutabilidad por estado y rechazo con motivo', () => {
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
    api.rechazar.mockResolvedValue({ id: 2, estado: 'rechazada' })
  })

  it('solo permite editar y eliminar cuando la factura está pendiente', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Empresa Demo', rol: 'empresa' })
    const wrapper = mount(FacturasView)
    await flushPromises()

    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(5)

    // Las acciones viven en el detalle: la fila solo muestra Ver y PDF.
    expect(rows[0].find('[data-test="edit"]').exists()).toBe(false)
    expect(rows[0].find('[data-test="delete"]').exists()).toBe(false)

    // pendiente / emitida / entregada: editar y eliminar dentro del detalle.
    await rows[0].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="detail-editar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-eliminar"]').exists()).toBe(true)
    await wrapper.find('[data-test="detail-close"]').trigger('click')
    await flushPromises()

    // firmada/completada, rechazada y recibida/completada: sin editar ni eliminar.
    for (const index of [2, 3, 4]) {
      await rows[index].find('[data-test="ver"]').trigger('click')
      await flushPromises()
      expect(wrapper.find('[data-test="detail-editar"]').exists()).toBe(false)
      expect(wrapper.find('[data-test="detail-eliminar"]').exists()).toBe(false)
      await wrapper.find('[data-test="detail-close"]').trigger('click')
      await flushPromises()
    }
  })

  it('el rechazo exige motivo de al menos 10 caracteres y lo envía recortado', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Luis', rol: 'bodeguero' })
    const wrapper = mount(FacturasView)
    await flushPromises()

    await wrapper.findAll('tbody tr')[1].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="detail-rechazar"]').trigger('click')
    expect(wrapper.find('[data-test="rechazo-modal"]').exists()).toBe(true)

    // Vacío o menor a 10 caracteres mantiene el botón deshabilitado
    expect(wrapper.find('[data-test="rechazo-confirm"]').attributes('disabled')).toBeDefined()
    await wrapper.find('[data-test="motivo"]').setValue('Incompleta') // 10 chars exactos? 'Incompleta' tiene 10
    await wrapper.find('[data-test="motivo"]').setValue('Muy corta') // 9 chars
    expect(wrapper.find('[data-test="rechazo-confirm"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-test="motivo"]').setValue('  Producto llegó averiado  ')
    expect(wrapper.find('[data-test="rechazo-confirm"]').attributes('disabled')).toBeUndefined()

    await wrapper.find('[data-test="rechazo-confirm"]').trigger('click')
    await flushPromises()

    expect(api.rechazar).toHaveBeenCalledWith(2, 'Producto llegó averiado')
    expect(wrapper.find('[data-test="rechazo-modal"]').exists()).toBe(false)
  })

  it('muestra el badge rechazada, motivo_rechazo y empresa_nombre en el detalle', () => {
    const badge = mount(StatusBadge, { props: { estado: 'rechazada' } })
    expect(badge.classes()).toContain('status-badge--rechazada')
    expect(badge.text()).toBe('rechazada')

    const detail = mount(FacturaDetalleContenido, {
      props: {
        mostrarEmpresa: true,
        factura: {
          id: 4,
          numero: 'FE-0004',
          empresa_nombre: 'Distribuidora Andina S.A.S.',
          estado: 'rechazada',
          fecha_emision: '2026-11-18T10:30:00',
          forma_pago: 'contado',
          medio_pago: 'efectivo',
          moneda: 'COP',
          trazabilidad: {
            creada_por: 'Luis Gómez',
            motivo_rechazo: 'Faltaron dos cajas en la entrega',
          },
        },
      },
    })

    expect(detail.find('[data-test="detail-empresa"]').text()).toContain('Distribuidora Andina S.A.S.')
    expect(detail.find('[data-test="motivo-rechazo"]').text()).toContain('Faltaron dos cajas en la entrega')
  })
})
