import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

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
vi.mock('../src/modules/gestion/api/tiposApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }), create: vi.fn() } }))

vi.mock('../src/shared/api/clienteHttp', () => ({
  default: {},
  getErrorMessage: vi.fn((error) => error?.message || 'Error'),
  isDuplicateError: vi.fn(() => false),
}))

import FacturasView from '../src/modules/facturas/views/FacturasView.vue'
import PanelFirma from '../src/shared/ui/PanelFirma.vue'
import FacturaDetalleContenido from '../src/modules/facturas/components/FacturaDetalleContenido.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

const FIRMA = 'data:image/png;base64,YWJj'

const filas = [
  { id: 1, numero: 'FE-0001', estado: 'emitida', cliente_nombre: 'Juan Pérez', fecha_emision: '2026-11-18', total: 36750 },
  { id: 2, numero: 'FE-0002', estado: 'entregada', cliente_nombre: 'Juan Pérez', fecha_emision: '2026-11-18', total: 10000 },
  { id: 3, numero: 'FE-0003', estado: 'firmada', cliente_nombre: 'Juan Pérez', fecha_emision: '2026-11-18', total: 20000 },
  { id: 4, numero: 'FE-0004', estado: 'rechazada', cliente_nombre: 'Juan Pérez', fecha_emision: '2026-11-18', total: 30000 },
  { id: 5, numero: 'FE-0005', estado: 'recibida', cliente_nombre: 'Juan Pérez', fecha_emision: '2026-11-18', total: 40000 },
]

const mountView = async (rol = 'admin') => {
  useAuthStore().saveSession('token-123', { nombre: 'Usuario', rol })
  const wrapper = mount(FacturasView)
  await flushPromises()
  return wrapper
}

describe('Test 24 — FacturasView (listado, detalle y acciones)', () => {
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
    api.entregar.mockResolvedValue({ id: 1, estado: 'entregada' })
    api.aceptar.mockResolvedValue({ id: 2, estado: 'firmada' })
    api.rechazar.mockResolvedValue({ id: 2, estado: 'rechazada' })
    api.recibir.mockResolvedValue({ id: 3, estado: 'recibida' })
    api.remove.mockResolvedValue({ detail: 'Eliminado' })
    api.descargarPdf.mockResolvedValue('FE-0001.pdf')
  })

  it('muestra el listado con las columnas del contrato y el filtro de estados', async () => {
    const wrapper = await mountView('empresa')

    const headers = wrapper.findAll('th').map((th) => th.text())
    expect(headers).toContain('Número')
    expect(headers).toContain('Cliente / Destino')
    expect(headers).toContain('Estado')
    expect(headers).toContain('Total')
    expect(wrapper.findAll('tbody tr')).toHaveLength(5)
    expect(wrapper.find('[data-test="create-venta"]').text()).toContain('Nueva venta')
    expect(wrapper.find('[data-test="create-traslado"]').text()).toContain('Nuevo traslado')
    expect(api.list).toHaveBeenCalledWith({ q: '', page: 1, limit: 10 })

    const opciones = wrapper.findAll('[data-test="estado-filter"] option').map((o) => o.text())
    expect(opciones).toEqual(['Todos', 'Pendiente', 'Completada', 'Rechazada'])
  })

  it('el admin solo consulta facturas y descarga PDF (no crea ni opera)', async () => {
    const wrapper = await mountView('admin')
    const filasDom = wrapper.findAll('tbody tr')

    expect(wrapper.find('[data-test="create-venta"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="create-traslado"]').exists()).toBe(false)

    const creada = filasDom[0]
    expect(creada.find('[data-test="ver"]').exists()).toBe(true)
    expect(creada.find('[data-test="pdf"]').exists()).toBe(false)

    await creada.find('[data-test="ver"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="detail-pdf"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-entregar"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="detail-editar"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="detail-eliminar"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="detail-aceptar"]').exists()).toBe(false)
  })

  it('el bodeguero acepta o rechaza traslados desde el detalle', async () => {
    const wrapper = await mountView('bodeguero')

    const pendiente = wrapper.findAll('tbody tr')[1]
    expect(pendiente.find('[data-test="ver"]').exists()).toBe(true)

    await pendiente.find('[data-test="ver"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="detail-aceptar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-rechazar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-pdf"]').exists()).toBe(true)
  })

  it('no muestra editar ni eliminar después de confirmar la creación', async () => {
    const wrapper = await mountView('empresa')
    const filasDom = wrapper.findAll('tbody tr')

    expect(filasDom[1].find('[data-test="delete"]').exists()).toBe(false)

    await filasDom[0].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="detail-editar"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="detail-eliminar"]').exists()).toBe(false)
  })

  it('ya no muestra el botón entregar en el modal de detalle', async () => {
    const wrapper = await mountView('empresa')

    await wrapper.findAll('tbody tr')[0].find('[data-test="ver"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-test="detail-modal"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-entregar"]').exists()).toBe(false)
  })

  it('aceptar completa la factura sin firma y mantiene el modal persistente', async () => {
    const wrapper = await mountView('bodeguero')

    await wrapper.findAll('tbody tr')[1].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="detail-aceptar"]').trigger('click')
    await flushPromises()

    expect(api.aceptar).toHaveBeenCalledWith(2)
    expect(wrapper.find('[data-test="firma-modal"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="detail-modal"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-estado"]').text()).toBe('Completada')
  })

  it('rechazar exige motivo y lo envía recortado', async () => {
    const wrapper = await mountView('bodeguero')

    await wrapper.findAll('tbody tr')[1].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="detail-rechazar"]').trigger('click')

    expect(wrapper.find('[data-test="rechazo-confirm"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-test="motivo"]').setValue('Corto')
    expect(wrapper.find('[data-test="rechazo-confirm"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-test="motivo"]').setValue('  Cantidad incorrecta  ')
    expect(wrapper.find('[data-test="rechazo-confirm"]').attributes('disabled')).toBeUndefined()
    await wrapper.find('[data-test="rechazo-confirm"]').trigger('click')
    await flushPromises()

    expect(api.rechazar).toHaveBeenCalledWith(2, 'Cantidad incorrecta')
  })

  it('recibir llama al endpoint y PDF abre la vista previa sin descargar', async () => {
    const wrapper = await mountView('empresa')

    await wrapper.findAll('tbody tr')[0].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="detail-recibir"]').trigger('click')
    await flushPromises()
    expect(api.recibir).toHaveBeenCalledWith(1)

    // El botón PDF vive dentro del modal de detalle y abre la vista previa sin descargar de una.
    expect(wrapper.findAll('tbody tr')[0].find('[data-test="pdf"]').exists()).toBe(false)
    await wrapper.find('[data-test="detail-pdf"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-test="pdf-modal"]').exists()).toBe(true)
    expect(api.descargarPdf).not.toHaveBeenCalled()

    // La descarga solo ocurre al pedirla desde el propio modal.
    await wrapper.find('[data-test="pdf-descargar"]').trigger('click')
    await flushPromises()

    expect(api.descargarPdf).toHaveBeenCalledWith(1, 'FE-0001')
    expect(wrapper.text()).toContain('Descargando FE-0001.pdf.')
  })

  it('Ver carga el detalle completo', async () => {
    const wrapper = await mountView()

    await wrapper.findAll('tbody tr')[0].find('[data-test="ver"]').trigger('click')
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith(1)
    expect(wrapper.find('[data-test="detail-modal"]').exists()).toBe(true)
    expect(wrapper.findComponent(FacturaDetalleContenido).exists()).toBe(true)
  })

  it('filtra facturas por tipo Venta o Traslado desde el selector Tipo', async () => {
    const wrapper = await mountView()
    api.list.mockClear()

    await wrapper.find('[data-test="tipo-filter"]').setValue('traslado')
    await new Promise((resolve) => setTimeout(resolve, 350))
    await flushPromises()

    expect(api.list).toHaveBeenCalledWith(
      expect.objectContaining({ tipo_factura: 'traslado' }),
    )
  })

  it('registra productos nuevos en la bodega origen vía POST /tipos antes de crear la factura', async () => {
    const tipos = await import('../src/modules/gestion/api/tiposApi')
    const bodegas = await import('../src/modules/gestion/api/bodegasApi')
    const spyBodegas = vi.spyOn(bodegas.default, 'list').mockResolvedValueOnce({
      data: [{ id: 2, nombre: 'Bodega Norte', estado: true }],
    })
    const spyCreateTipo = vi.spyOn(tipos.default, 'create').mockResolvedValueOnce({
      id: 77,
      nombre: 'Caja Térmica XL',
      bodega_id: 2,
    })
    api.create.mockResolvedValueOnce({ id: 90, numero: 'FE-0090', estado: 'pendiente' })

    const wrapper = await mountView('bodeguero')
    await wrapper.find('[data-test="create-venta"]').trigger('click')
    await flushPromises()

    await wrapper.find('[data-test="field-cliente_nombre"]').setValue('Cliente Ocasional')
    await wrapper.find('[data-test="field-cliente_documento"]').setValue('1020304050')
    await wrapper.find('[data-test="field-cliente_correo"]').setValue('cliente@ocasional.com')
    await wrapper.find('[data-test="field-bodega_id"]').setValue('2')
    await wrapper.find('[data-test="field-forma_pago"]').setValue('contado')
    await wrapper.find('[data-test="field-medio_pago"]').setValue('efectivo')

    await wrapper.find('[data-test="linea-tipo_id-0"]').setValue('Caja Térmica XL')
    await wrapper.find('[data-test="linea-cantidad-0"]').setValue('2')
    await wrapper.find('[data-test="linea-precio_unitario-0"]').setValue('15000')
    await wrapper.find('[data-test="factura-form"] form').trigger('submit')
    await flushPromises()

    await wrapper.find('[data-test="confirm"]').trigger('click')
    await flushPromises()

    expect(spyCreateTipo).toHaveBeenCalledWith({
      nombre: 'Caja Térmica XL',
      bodega_id: 2,
    })
    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({
        bodega_id: 2,
        detalle: [
          expect.objectContaining({
            tipo_id: 77,
            descripcion: 'Caja Térmica XL',
          }),
        ],
      }),
    )
    spyCreateTipo.mockRestore()
    spyBodegas.mockRestore()
  })

  it('si POST /tipos devuelve 400 porque ya existe en esa bodega, recarga todas las páginas y reutiliza el tipo_id', async () => {
    const tipos = await import('../src/modules/gestion/api/tiposApi')
    const bodegas = await import('../src/modules/gestion/api/bodegasApi')
    const spyBodegas = vi.spyOn(bodegas.default, 'list').mockResolvedValueOnce({
      data: [{ id: 2, nombre: 'Bodega Norte', estado: true }],
    })
    const spyListTipos = vi
      .spyOn(tipos.default, 'list')
      .mockResolvedValueOnce({ data: [], total: 0 })
      .mockResolvedValueOnce({ data: [{ id: 1, nombre: 'Otro', bodega_id: 2 }], total: 120 })
      .mockResolvedValueOnce({ data: [{ id: 88, nombre: 'Caja Térmica XL', bodega_id: 2 }], total: 120 })
    const spyCreateTipo = vi.spyOn(tipos.default, 'create').mockRejectedValueOnce({
      response: { status: 400 },
    })
    api.create.mockResolvedValueOnce({ id: 91, numero: 'FE-0091', estado: 'pendiente' })

    const wrapper = await mountView('bodeguero')
    await wrapper.find('[data-test="create-venta"]').trigger('click')
    await flushPromises()

    await wrapper.find('[data-test="field-cliente_nombre"]').setValue('Cliente Ocasional')
    await wrapper.find('[data-test="field-cliente_documento"]').setValue('1020304050')
    await wrapper.find('[data-test="field-cliente_correo"]').setValue('cliente@ocasional.com')
    await wrapper.find('[data-test="field-bodega_id"]').setValue('2')
    await wrapper.find('[data-test="field-forma_pago"]').setValue('contado')
    await wrapper.find('[data-test="field-medio_pago"]').setValue('efectivo')

    await wrapper.find('[data-test="linea-tipo_id-0"]').setValue('Caja Térmica XL')
    await wrapper.find('[data-test="linea-cantidad-0"]').setValue('2')
    await wrapper.find('[data-test="linea-precio_unitario-0"]').setValue('15000')
    await wrapper.find('[data-test="factura-form"] form').trigger('submit')
    await flushPromises()

    await wrapper.find('[data-test="confirm"]').trigger('click')
    await flushPromises()

    expect(spyListTipos).toHaveBeenCalledWith({ page: 2, limit: 100, estado: true })
    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({
        bodega_id: 2,
        detalle: [
          expect.objectContaining({
            tipo_id: 88,
            descripcion: 'Caja Térmica XL',
          }),
        ],
      }),
    )
    spyCreateTipo.mockRestore()
    spyListTipos.mockRestore()
    spyBodegas.mockRestore()
  })
})
