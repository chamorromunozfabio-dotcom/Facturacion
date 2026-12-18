import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const FIRMA = 'data:image/png;base64,YWJj'

const bodegas = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

const usuarios = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

const roles = vi.hoisted(() => ({ list: vi.fn() }))
const empresas = vi.hoisted(() => ({ listActivas: vi.fn() }))

vi.mock('../src/modules/gestion/api/bodegasApi', () => ({ default: bodegas }))
vi.mock('../src/modules/gestion/api/usuariosApi', () => ({ default: usuarios }))
vi.mock('../src/modules/gestion/api/rolesApi', () => ({ default: roles }))
vi.mock('../src/modules/empresas/api/empresasApi', () => ({ default: empresas }))

import { resolveApiModes } from '../src/shared/config/modosApi'
import facturasApi from '../src/modules/facturas/api/facturasApi'
import BodegasView from '../src/modules/gestion/views/BodegasView.vue'
import UsuariosView from '../src/modules/gestion/views/UsuariosView.vue'
import EtiquetaEstado from '../src/shared/ui/EtiquetaEstado.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

describe('Test 33 — Contrato definitivo del backend', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })

    bodegas.list.mockResolvedValue({ data: [], total: 0, page: 1, limit: 10 })
    usuarios.list.mockResolvedValue({ data: [], total: 0, page: 1, limit: 10 })
    roles.list.mockResolvedValue({
      data: [
        { id: 1, nombre: 'admin' },
        { id: 2, nombre: 'bodeguero' },
        { id: 3, nombre: 'cliente' },
      ],
      total: 3,
      page: 1,
      limit: 100,
    })
    bodegas.create.mockResolvedValue({ id: 2, nombre: 'Bodega Sur' })
    usuarios.create.mockResolvedValue({ id: 4, nombre: 'Nuevo' })
    empresas.listActivas.mockResolvedValue({
      data: [{ id: 1, razon_social: 'Distribuidora Andina S.A.S.' }],
    })
  })

  it('la API real de facturas ya no necesita mocks', () => {
    expect(resolveApiModes({ VITE_USE_MOCKS: 'false', VITE_FACTURAS_MOCKS: 'false' })).toEqual({
      authMocks: false,
      catalogsMocks: false,
      facturasMocks: false,
    })
  })

  it('usa los estados definitivos emitida, pendiente, firmada y recibida', async () => {
    expect((await facturasApi.entregar(2)).estado).toBe('pendiente')
    expect((await facturasApi.aceptar(3, FIRMA)).estado).toBe('firmada')
    expect((await facturasApi.rechazar(4, 'Cantidad incorrecta')).estado).toBe('rechazada')
    expect((await facturasApi.recibir(5)).estado).toBe('recibida')

    for (const estado of ['emitida', 'pendiente', 'firmada', 'rechazada', 'recibida']) {
      const badge = mount(EtiquetaEstado, { props: { estado } })
      expect(badge.classes()).toContain(`status-badge--${estado}`)
      expect(badge.text()).toBe(estado)
    }
  })

  it('usa el formato de número FE-0001 y el PDF con ese nombre', async () => {
    const listado = await facturasApi.list({ q: 'FE-0001', page: 1, limit: 10 })
    expect(listado.data[0].numero).toBe('FE-0001')
    expect(await facturasApi.descargarPdf(1, 'FE-0001')).toBe('FE-0001.pdf')
  })

  it('Bodegas envía recibe_* y los campos nuevos', async () => {
    const wrapper = mount(BodegasView)
    await flushPromises()
    await wrapper.find('[data-test="create"]').trigger('click')

    for (const key of ['codigo', 'correo', 'bodeguero_id']) {
      expect(wrapper.find(`[data-test="field-${key}"]`).exists()).toBe(true)
    }
    expect(wrapper.find('[data-test="field-responsable_nombre"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="field-recibe_nombre"]').exists()).toBe(false)

    const datos = {
      nombre: 'Bodega Sur',
      codigo: 'SUR-01',
      direccion: 'Calle 1 2 3',
      ciudad: 'Bogotá',
      departamento: 'Cundinamarca',
      telefono: '3001234567',
      correo: 'sur@entrega.com',
      empresa_id: 1,
    }
    for (const [key, value] of Object.entries(datos)) {
      await wrapper.find(`[data-test="field-${key}"]`).setValue(value)
    }
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(bodegas.create).toHaveBeenCalledWith(expect.objectContaining(datos))
  })

  it('Usuarios acepta PA y deja opcionales los datos adicionales del usuario', async () => {
    const wrapper = mount(UsuariosView)
    await flushPromises()
    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-rol_id"]').setValue('1')

    expect(wrapper.find('[data-test="field-ciudad"]').exists()).toBe(true)
    const tipos = wrapper.findAll('[data-test="field-tipo_documento"] option').map((o) => o.text())
    expect(tipos).toContain('PA')

    await wrapper.find('[data-test="field-nombre"]').setValue('Pedro')
    await wrapper.find('[data-test="field-correo"]').setValue('pedro@bodega.com')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Clave123*')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(usuarios.create).toHaveBeenCalledWith({
      nombre: 'Pedro',
      correo: 'pedro@bodega.com',
      contrasena: 'Clave123*',
      rol_id: 1,
    })
  })
})
