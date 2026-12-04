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

vi.mock('../src/modules/catalogos/api/usuariosApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('../src/modules/catalogos/api/bodegasApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))
vi.mock('../src/modules/catalogos/api/tiposApi', () => ({ default: { list: vi.fn().mockResolvedValue({ data: [] }) } }))

vi.mock('../src/shared/api/clienteHttp', () => ({
  default: {},
  getErrorMessage: vi.fn((error) => error?.message || 'Error'),
  isDuplicateError: vi.fn(() => false),
}))

import FacturasView from '../src/modules/facturas/views/FacturasView.vue'
import PanelFirma from '../src/shared/ui/PanelFirma.vue'
import FacturaDetalleContenido from '../src/modules/facturas/components/FacturaDetalleContenido.vue'
import { useAuthStore } from '../src/modules/auth/store/authStore'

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
    const wrapper = await mountView()

    const headers = wrapper.findAll('th').map((th) => th.text())
    expect(headers).toContain('Número')
    expect(headers).toContain('Cliente')
    expect(headers).toContain('Estado')
    expect(headers).toContain('Total')
    expect(wrapper.findAll('tbody tr')).toHaveLength(5)
    expect(wrapper.find('[data-test="create"]').text()).toBe('Nueva factura')
    expect(api.list).toHaveBeenCalledWith({ q: '', page: 1, limit: 10 })

    const opciones = wrapper.findAll('[data-test="estado-filter"] option').map((o) => o.text())
    expect(opciones).toEqual(['Todos', 'Emitida', 'Pendiente', 'Firmada', 'Rechazada', 'Completada'])
  })

  it('el admin ve acciones distintas según el estado dentro del detalle', async () => {
    const wrapper = await mountView()
    const filasDom = wrapper.findAll('tbody tr')

    // La fila solo muestra Ver y PDF: las acciones viven en el detalle.
    const creada = filasDom[0]
    expect(creada.find('[data-test="ver"]').exists()).toBe(true)
    expect(creada.find('[data-test="pdf"]').exists()).toBe(true)
    expect(creada.find('[data-test="edit"]').exists()).toBe(false)
    expect(creada.find('[data-test="entregar"]').exists()).toBe(false)

    // emitida → entregar, editar y eliminar dentro del detalle.
    await creada.find('[data-test="ver"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="detail-entregar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-editar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-eliminar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-aceptar"]').exists()).toBe(false)
    await wrapper.find('[data-test="detail-close"]').trigger('click')
    await flushPromises()

    // firmada → recibir dentro del detalle.
    await filasDom[2].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="detail-recibir"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-editar"]').exists()).toBe(false)
    await wrapper.find('[data-test="detail-close"]').trigger('click')
    await flushPromises()

    // recibida → sin acciones en el detalle.
    await filasDom[4].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="detail-recibir"]').exists()).toBe(false)
  })

  it('el cliente solo ve desde entregada y acepta o rechaza desde el detalle', async () => {
    const wrapper = await mountView('cliente')

    expect(wrapper.find('[data-test="create"]').exists()).toBe(false)
    const opciones = wrapper.findAll('[data-test="estado-filter"] option').map((o) => o.text())
    expect(opciones).toEqual(['Todos', 'Pendiente', 'Rechazada', 'Completada'])
    expect(wrapper.findAll('tbody tr')[2].find('.status-badge').text()).toBe('Completada')

    const entregada = wrapper.findAll('tbody tr')[1]
    expect(entregada.find('[data-test="ver"]').exists()).toBe(true)
    expect(entregada.find('[data-test="aceptar"]').exists()).toBe(false)
    expect(entregada.find('[data-test="entregar"]').exists()).toBe(false)

    await entregada.find('[data-test="ver"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="detail-aceptar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-rechazar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="detail-entregar"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="detail-editar"]').exists()).toBe(false)
  })

  it('el admin elimina una factura emitida solo después de confirmar', async () => {
    const wrapper = await mountView()
    const filasDom = wrapper.findAll('tbody tr')

    expect(filasDom[1].find('[data-test="delete"]').exists()).toBe(false)

    await filasDom[0].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="detail-eliminar"]').trigger('click')
    expect(wrapper.find('[data-test="confirm-delete"]').exists()).toBe(true)
    expect(api.remove).not.toHaveBeenCalled()

    await wrapper.find('[data-test="confirm"]').trigger('click')
    await flushPromises()

    expect(api.remove).toHaveBeenCalledWith(1)
    expect(wrapper.text()).toContain('Factura eliminada.')
    expect(wrapper.findAll('tbody tr')).toHaveLength(4)
  })

  it('entregar cambia el estado en la fila', async () => {
    const wrapper = await mountView()

    await wrapper.findAll('tbody tr')[0].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="detail-entregar"]').trigger('click')
    await flushPromises()

    expect(api.entregar).toHaveBeenCalledWith(1)
    expect(wrapper.text()).toContain('Factura entregada al cliente.')
  })

  it('aceptar valida la firma y la envía completa', async () => {
    const wrapper = await mountView('cliente')

    await wrapper.findAll('tbody tr')[1].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="detail-aceptar"]').trigger('click')
    expect(wrapper.find('[data-test="firma-modal"]').exists()).toBe(true)

    await wrapper.find('[data-test="firma-confirm"]').trigger('click')
    expect(wrapper.find('[data-test="firma-error"]').text()).toContain('imagen PNG')

    wrapper.findComponent(PanelFirma).vm.$emit('update:modelValue', FIRMA)
    await nextTick()
    await wrapper.find('[data-test="firma-confirm"]').trigger('click')
    await flushPromises()

    expect(api.aceptar).toHaveBeenCalledWith(2, FIRMA)
    expect(wrapper.find('[data-test="firma-modal"]').exists()).toBe(false)
  })

  it('rechazar exige motivo y lo envía recortado', async () => {
    const wrapper = await mountView('cliente')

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
    const wrapper = await mountView()

    await wrapper.findAll('tbody tr')[2].find('[data-test="ver"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-test="detail-recibir"]').trigger('click')
    await flushPromises()
    expect(api.recibir).toHaveBeenCalledWith(3)

    // El botón PDF sigue en la fila y abre el modal de vista previa: no descarga de una.
    await wrapper.findAll('tbody tr')[0].find('[data-test="pdf"]').trigger('click')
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
})
