import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
}))

const roles = vi.hoisted(() => ({ list: vi.fn() }))
const empresas = vi.hoisted(() => ({ listActivas: vi.fn() }))

vi.mock('../src/modules/catalogos/api/usuariosApi', () => ({ default: api }))
vi.mock('../src/modules/catalogos/api/rolesApi', () => ({ default: roles }))
vi.mock('../src/modules/empresas/api/empresasApi', () => ({ default: empresas }))

import { hasPermission, plantillaDelRol, tienePermiso } from '../src/shared/config/reglasPermisos'
import { visibleMenuFor } from '../src/shared/config/menuNavegacion'
import { useAuthStore } from '../src/modules/auth/store/authStore'
import UsuariosView from '../src/modules/catalogos/views/UsuariosView.vue'

const ROLES_BACKEND = [
  { id: 1, nombre: 'admin', estado: true },
  { id: 2, nombre: 'bodeguero', estado: true },
  { id: 3, nombre: 'cliente', estado: true },
  { id: 4, nombre: 'empresa', estado: true },
]

const bodegueroRow = {
  id: 7,
  nombre: 'Luis Gómez',
  correo: 'luis@entrega.com',
  rol: 'bodeguero',
  rol_id: 2,
  empresa_id: 1,
  empresa_nombre: 'Distribuidora Andina S.A.S.',
}

describe('Test 68 — Rol empresa: permisos, navegación y usuarios', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    api.list.mockResolvedValue({ data: [bodegueroRow], total: 1, page: 1, limit: 10 })
    api.create.mockResolvedValue({ ...bodegueroRow, id: 8, nombre: 'Nuevo bodeguero' })
    roles.list.mockResolvedValue({
      data: ROLES_BACKEND,
      total: ROLES_BACKEND.length,
      page: 1,
      limit: 100,
    })
    empresas.listActivas.mockResolvedValue({
      data: [{ id: 1, razon_social: 'Distribuidora Andina S.A.S.' }],
    })
  })

  it('la matriz del rol empresa gestiona su equipo pero no acepta facturas', () => {
    expect(hasPermission('empresa', 'usuarios', 'view')).toBe(false)
    expect(hasPermission('empresa', 'bodegas', 'delete')).toBe(true)
    expect(hasPermission('empresa', 'facturas', 'entregar')).toBe(true)
    expect(hasPermission('empresa', 'facturas', 'aceptar')).toBe(false)
    expect(hasPermission('empresa', 'facturas', 'rechazar')).toBe(false)
    expect(hasPermission('empresa', 'empresas', 'view')).toBe(false)
    expect(hasPermission('empresa', 'roles', 'view')).toBe(false)
  })

  it('los permisos reales del backend no pueden abrir Empresas, Usuarios ni aceptar facturas', () => {
    const permisos = [
      { nombre: 'empresas_view' },
      { nombre: 'facturas_aceptar' },
      { nombre: 'facturas_rechazar' },
      { nombre: 'usuarios_view' },
    ]

    expect(tienePermiso(permisos, 'empresa', 'empresas', 'view')).toBe(false)
    expect(tienePermiso(permisos, 'empresa', 'facturas', 'aceptar')).toBe(false)
    expect(tienePermiso(permisos, 'empresa', 'facturas', 'rechazar')).toBe(false)
    expect(tienePermiso(permisos, 'empresa', 'usuarios', 'view')).toBe(false)
    expect(tienePermiso(permisos, 'admin', 'empresas', 'view')).toBe(true)
    expect(tienePermiso(permisos, 'cliente', 'empresas', 'view')).toBe(false)
  })

  it('la plantilla del rol no incluye acciones exclusivas de admin o cliente', () => {
    const plantilla = plantillaDelRol('empresa')

    expect(plantilla).toContain('bodegas:view')
    expect(plantilla).toContain('facturas:pdf')
    expect(plantilla).not.toContain('usuarios:view')
    expect(plantilla).not.toContain('facturas:aceptar')
    expect(plantilla).not.toContain('facturas:rechazar')
    expect(plantilla).not.toContain('empresas:view')
    expect(plantilla).not.toContain('roles:view')
  })

  it('el menú de empresa muestra Gestión de bodegas, Facturas y Estadísticas (sin Usuarios, Empresas, Permisos ni Roles)', () => {
    const labels = visibleMenuFor('empresa', []).map((item) => item.label)

    expect(labels).toEqual(['Inicio', 'Gestión de bodegas', 'Facturas', 'Estadísticas'])
    expect(visibleMenuFor('admin', []).map((item) => item.label)).toContain('Gestión de empresas')
    expect(visibleMenuFor('admin', []).map((item) => item.label)).toContain('Gestión de usuarios')
    expect(
      visibleMenuFor('admin', []).map((item) => item.label),
    ).not.toContain('Mi Empresa')
    expect(
      visibleMenuFor('empresa', [{ nombre: 'empresas_view' }, { nombre: 'usuarios_view' }]).map(
        (item) => item.label,
      ),
    ).not.toContain('Usuarios')
  })

  it('el admin no ve empresa en el selector al crear nuevo usuario', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })

    const wrapper = mount(UsuariosView)
    await flushPromises()
    await wrapper.find('[data-test="create"]').trigger('click')
    await flushPromises()

    const opciones = wrapper
      .findAll('[data-test="field-rol_id"] option')
      .map((option) => option.text())

    expect(opciones).toEqual(['admin', 'bodeguero', 'cliente'])
  })

  it('el admin puede crear un bodeguero asignando empresa y normaliza la respuesta objeto', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    api.create.mockResolvedValueOnce({
      id: 12,
      nombre: 'Pedro Bodega',
      correo: 'pedro.bodega@andina.com',
      rol: { id: 2, nombre: 'bodeguero' },
      empresa: { id: 1, razon_social: 'Distribuidora Andina S.A.S.' },
    })

    const wrapper = mount(UsuariosView)
    await flushPromises()
    await wrapper.find('[data-test="create"]').trigger('click')
    await flushPromises()

    await wrapper.find('[data-test="field-nombre"]').setValue('Pedro Bodega')
    await wrapper.find('[data-test="field-correo"]').setValue('pedro.bodega@andina.com')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Bodega123*')
    await wrapper.find('[data-test="field-rol_id"]').setValue('2')
    await flushPromises()

    expect(wrapper.find('[data-test="field-empresa_id"]').exists()).toBe(true)
    await wrapper.find('[data-test="field-empresa_id"]').setValue('1')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.create).toHaveBeenCalledWith({
      nombre: 'Pedro Bodega',
      correo: 'pedro.bodega@andina.com',
      contrasena: 'Bodega123*',
      rol_id: 2,
      empresa_id: 1,
    })
    expect(wrapper.text()).toContain('bodeguero')
    expect(wrapper.text()).toContain('Distribuidora Andina S.A.S.')
    expect(wrapper.text()).not.toContain('[object Object]')
  })

  it('al editar un usuario sin cambiar rol_id ni empresa_id no dispara cambios falsos', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    api.list.mockResolvedValueOnce({
      data: [
        {
          id: 15,
          nombre: 'Luis Gómez',
          correo: 'luis@entrega.com',
          rol: { id: 2, nombre: 'bodeguero' },
          empresa: { id: 1, razon_social: 'Distribuidora Andina S.A.S.' },
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
    })

    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="edit"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-test="field-empresa_id"]').element.value).toBe('1')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.update).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('No hay cambios')
  })

  it('oculta las cuentas con rol empresa del listado y filtro de Usuarios', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    api.list.mockResolvedValueOnce({
      data: [
        bodegueroRow,
        {
          id: 99,
          nombre: 'Ana Torres',
          correo: 'empresa@andina.com',
          rol: 'empresa',
          rol_id: 4,
          empresa_nombre: 'Distribuidora Andina S.A.S.',
        },
      ],
      total: 2,
      page: 1,
      limit: 10,
    })

    const wrapper = mount(UsuariosView)
    await flushPromises()

    expect(wrapper.text()).toContain('Luis Gómez')
    expect(wrapper.text()).not.toContain('empresa@andina.com')
    const opcionesFiltro = wrapper
      .findAll('[data-test="role-filter"] option')
      .map((option) => option.text())
    expect(opcionesFiltro).not.toContain('empresa')
  })
})
