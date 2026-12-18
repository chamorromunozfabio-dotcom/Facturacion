import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const rolesApi = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  setPermisos: vi.fn(),
  cambiarEstado: vi.fn(),
}))

const permisosApi = vi.hoisted(() => ({
  list: vi.fn(),
}))

vi.mock('../src/modules/gestion/api/rolesApi', () => ({ default: rolesApi }))
vi.mock('../src/modules/permisos/api/permisosApi', () => ({ default: permisosApi }))

import RolesView from '../src/modules/gestion/views/RolesView.vue'
import { useAuthStore } from '../src/modules/autenticacion/store/autenticacionStore'

describe('RolesView — permisos al crear/editar y protección de roles base', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    useAuthStore().saveSession('token-123', { nombre: 'Admin', rol: 'admin' })
    useAuthStore().fetchMe = vi.fn().mockResolvedValue(null)
    vi.clearAllMocks()

    rolesApi.list.mockResolvedValue({
      data: [
        {
          id: 1,
          nombre: 'admin',
          descripcion: 'Administrador',
          estado: true,
          permisos: [{ id: 1, nombre: 'facturas_view' }],
        },
        {
          id: 5,
          nombre: 'auditor',
          descripcion: 'Solo lectura',
          estado: true,
          permisos: [{ id: 1, nombre: 'facturas_view' }],
        },
      ],
      total: 2,
      page: 1,
      limit: 10,
    })
    permisosApi.list.mockResolvedValue({
      data: [
        { id: 1, nombre: 'facturas_view' },
        { id: 2, nombre: 'estadisticas_view' },
      ],
    })
    rolesApi.create.mockResolvedValue({
      id: 9,
      nombre: 'supervisor',
      descripcion: 'Supervisa',
      estado: true,
      permisos: [],
    })
    rolesApi.setPermisos.mockResolvedValue({
      id: 9,
      nombre: 'supervisor',
      permisos: [
        { id: 1, nombre: 'facturas_view' },
        { id: 2, nombre: 'estadisticas_view' },
      ],
    })
  })

  it('permite asignar permisos directamente al crear un rol nuevo', async () => {
    const wrapper = mount(RolesView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await flushPromises()

    await wrapper.find('[data-test="field-nombre"]').setValue('supervisor')
    await wrapper.find('[data-test="field-descripcion"]').setValue('Supervisa')
    await wrapper.find('[data-test="rol-perm-facturas_view"]').setValue(true)
    await wrapper.find('[data-test="rol-perm-estadisticas_view"]').setValue(true)

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(rolesApi.create).toHaveBeenCalledWith({
      nombre: 'supervisor',
      descripcion: 'Supervisa',
    })
    expect(rolesApi.setPermisos).toHaveBeenCalledWith(9, [1, 2])
    expect(wrapper.text()).toContain('2 permisos')
  })

  it('protege el nombre de los roles base al editar y permite ajustar permisos', async () => {
    rolesApi.list.mockResolvedValue({
      data: [
        { id: 1, nombre: 'admin', descripcion: 'Admin', estado: true, permisos: [] },
        {
          id: 5,
          nombre: 'auditor',
          descripcion: 'Solo lectura',
          estado: true,
          permisos: [{ id: 1, nombre: 'facturas_view' }],
        },
        {
          id: 2,
          nombre: 'bodeguero',
          descripcion: 'Bodeguero',
          estado: true,
          permisos: [{ id: 1, nombre: 'facturas_view' }],
        },
      ],
      total: 3,
      page: 1,
      limit: 10,
    })
    rolesApi.setPermisos.mockResolvedValue({
      id: 2,
      nombre: 'bodeguero',
      permisos: [
        { id: 1, nombre: 'facturas_view' },
        { id: 2, nombre: 'estadisticas_view' },
      ],
    })

    const wrapper = mount(RolesView)
    await flushPromises()

    // El admin no se puede editar; 'bodeguero' (rol base) es el segundo botón.
    await wrapper.findAll('[data-test="edit"]')[1].trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-test="field-nombre"]').attributes('disabled')).toBeDefined()
    await wrapper.find('[data-test="rol-perm-estadisticas_view"]').setValue(true)
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(rolesApi.update).not.toHaveBeenCalled()
    expect(rolesApi.setPermisos).toHaveBeenCalledWith(2, [1, 2])
  })

  it('desactivar se hace desde la tabla y solo para roles personalizados', async () => {
    rolesApi.cambiarEstado.mockResolvedValue({ id: 5, nombre: 'auditor', estado: false })

    const wrapper = mount(RolesView)
    await flushPromises()

    // El rol admin no tiene botón Editar ni Desactivar.
    const filas = wrapper.findAll('tbody tr')
    const filaAdmin = filas.find((fila) => fila.text().includes('admin'))
    expect(filaAdmin.find('[data-test="edit"]').exists()).toBe(false)
    expect(filaAdmin.find('[data-test="toggle-estado"]').exists()).toBe(false)

    const toggle = wrapper.find('[data-test="toggle-estado"]')
    expect(toggle.exists()).toBe(true)
    expect(toggle.text()).toContain('Desactivar')

    await toggle.trigger('click')
    await flushPromises()

    expect(rolesApi.cambiarEstado).toHaveBeenCalledWith(5, false)
    expect(wrapper.text()).toContain('Inactivo')
  })

  it('permite activar/desactivar empresa, bodeguero y cliente pero protege admin', async () => {
    rolesApi.list.mockResolvedValue({
      data: [
        { id: 1, nombre: 'admin', descripcion: 'Admin', estado: true, permisos: [] },
        { id: 2, nombre: 'bodeguero', descripcion: 'Bodeguero', estado: true, permisos: [] },
        { id: 3, nombre: 'cliente', descripcion: 'Cliente', estado: true, permisos: [] },
        { id: 4, nombre: 'empresa', descripcion: 'Empresa', estado: true, permisos: [] },
      ],
      total: 4,
      page: 1,
      limit: 10,
    })

    const wrapper = mount(RolesView)
    await flushPromises()

    // 4 roles, pero el admin queda protegido: solo 3 se pueden editar.
    expect(wrapper.findAll('[data-test="edit"]')).toHaveLength(3)
  })

  it('no llama a setPermisos al crear un rol sin permisos marcados', async () => {
    const wrapper = mount(RolesView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await flushPromises()

    // Ningún permiso viene marcado por defecto.
    const marcados = wrapper
      .findAll('input[type="checkbox"]')
      .filter((check) => check.element.checked)
    expect(marcados).toHaveLength(0)

    await wrapper.find('[data-test="field-nombre"]').setValue('auditoria')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(rolesApi.create).toHaveBeenCalledWith({ nombre: 'auditoria', descripcion: '' })
    expect(rolesApi.setPermisos).not.toHaveBeenCalled()
  })

  it('no se puede editar ni eliminar el rol admin; los personalizados sí', async () => {
    const wrapper = mount(RolesView)
    await flushPromises()

    const filas = wrapper.findAll('tbody tr')
    const filaAdmin = filas.find((fila) => fila.text().includes('admin'))
    const filaAuditor = filas.find((fila) => fila.text().includes('auditor'))

    // Sin botón Editar en admin → no llega al modal con Eliminar.
    expect(filaAdmin.find('[data-test="edit"]').exists()).toBe(false)
    expect(filaAuditor.find('[data-test="edit"]').exists()).toBe(true)

    await filaAuditor.find('[data-test="edit"]').trigger('click')
    expect(wrapper.find('[data-test="modal-delete"]').exists()).toBe(true)
  })
})
