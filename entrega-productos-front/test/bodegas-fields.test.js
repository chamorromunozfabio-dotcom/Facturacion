import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

const empresas = vi.hoisted(() => ({
  listActivas: vi.fn(),
}))

vi.mock('../src/modules/gestion/api/bodegasApi', () => ({ default: api }))
vi.mock('../src/modules/empresas/api/empresasApi', () => ({ default: empresas }))

import BodegasView from '../src/modules/gestion/views/BodegasView.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

const row = {
  id: 1,
  nombre: 'Bodega Central',
  codigo: 'BC-01',
  direccion: 'Calle Principal 123',
  ciudad: 'Bogotá',
  departamento: 'Cundinamarca',
  telefono: '3001234567',
  correo: 'bodega@entrega.com',
  recibe_nombre: 'María Rodríguez',
  recibe_documento: '1020304050',
  recibe_cargo: 'Jefe de bodega',
  recibe_telefono: '3109876543',
}

const datos = {
  nombre: 'Bodega Norte',
  codigo: 'BN-01',
  direccion: 'Carrera 10 20',
  ciudad: 'Bogotá',
  departamento: 'Cundinamarca',
  telefono: '3001234567',
  correo: 'norte@entrega.com',
  empresa_id: 1,
}

async function llenar(wrapper, valores = datos) {
  for (const [key, value] of Object.entries(valores)) {
    await wrapper.find(`[data-test="field-${key}"]`).setValue(value)
  }
}

describe('Test 18 — Campos nuevos de Bodega', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    vi.clearAllMocks()
    api.list.mockResolvedValue({ data: [row], total: 1, page: 1, limit: 10 })
    api.create.mockResolvedValue({ id: 2, nombre: 'Bodega Norte' })
    empresas.listActivas.mockResolvedValue({
      data: [{ id: 1, razon_social: 'Distribuidora Andina S.A.S.' }],
    })
  })

  it('muestra las columnas sugeridas por el líder', async () => {
    const wrapper = mount(BodegasView)
    await flushPromises()

    const headers = wrapper.findAll('th').map((th) => th.text())
    expect(headers).toContain('Ciudad')
    expect(headers).toContain('Responsable')
    expect(headers).toContain('Teléfono')
    expect(wrapper.text()).toContain('Bogotá')
    expect(wrapper.text()).toContain('María Rodríguez')
  })

  it('el formulario incluye los campos del contrato definitivo', async () => {
    const wrapper = mount(BodegasView)
    await flushPromises()
    await wrapper.find('[data-test="create"]').trigger('click')

    for (const key of [
      'nombre',
      'codigo',
      'direccion',
      'ciudad',
      'departamento',
      'telefono',
      'correo',
      'bodeguero_id',
    ]) {
      expect(wrapper.find(`[data-test="field-${key}"]`).exists()).toBe(true)
    }

    for (const hiddenKey of [
      'recibe_nombre',
      'recibe_documento',
      'recibe_cargo',
      'recibe_telefono',
    ]) {
      expect(wrapper.find(`[data-test="field-${hiddenKey}"]`).exists()).toBe(false)
    }
  })

  it('descarta las letras del teléfono mientras se escribe', async () => {
    const wrapper = mount(BodegasView)
    await flushPromises()
    await wrapper.find('[data-test="create"]').trigger('click')

    await llenar(wrapper, { ...datos, telefono: 'abc' })
    expect(wrapper.find('[data-test="field-telefono"]').element.value).toBe('')

    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('[data-test="error-telefono"]').text()).toBe('Escribe teléfono.')
    expect(api.create).not.toHaveBeenCalled()
  })

  it('rechaza un correo de la bodega inválido', async () => {
    const wrapper = mount(BodegasView)
    await flushPromises()
    await wrapper.find('[data-test="create"]').trigger('click')

    await llenar(wrapper, { ...datos, correo: 'no-es-correo' })
    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('[data-test="error-correo"]').text()).toBe(
      'Escribe un correo válido, como nombre@empresa.com.',
    )
  })

  it('oculta los campos recibe_* en el modal y los rellena al enviar', async () => {
    const wrapper = mount(BodegasView)
    await flushPromises()
    await wrapper.find('[data-test="create"]').trigger('click')

    expect(wrapper.find('[data-test="field-recibe_documento"]').exists()).toBe(false)
    await llenar(wrapper)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ...datos,
        recibe_nombre: 'Bodega Norte',
        recibe_telefono: '3001234567',
      }),
    )
  })
})
