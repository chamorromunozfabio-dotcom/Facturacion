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

vi.mock('../src/modules/catalogos/api/usuariosApi', () => ({ default: api }))
vi.mock('../src/modules/catalogos/api/rolesApi', () => ({ default: roles }))

import UsuariosView from '../src/modules/catalogos/views/UsuariosView.vue'
import { useAuthStore } from '../src/modules/auth/store/authStore'

const adminRow = { id: 1, nombre: 'Ana Pérez', correo: 'ana@entrega.com', rol: 'admin', rol_id: 1 }
const clientRow = {
  id: 3,
  nombre: 'Juan Pérez',
  correo: 'juan@cliente.com',
  rol: 'cliente',
  rol_id: 3,
  tipo_documento: 'CC',
  numero_documento: '1020304050',
  telefono: '3001234567',
  direccion: 'Calle 10 # 20-30',
}

describe('Test 19 — UsuariosView (roles y campos condicionales)', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    api.list.mockResolvedValue({ data: [adminRow, clientRow], total: 2, page: 1, limit: 10 })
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
    api.create.mockResolvedValue({ id: 4, nombre: 'Nuevo' })
    api.update.mockResolvedValue({ id: 3, nombre: 'Juan Actualizado' })
  })

  it('el administrador ve el filtro y todos los usuarios', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })

    const wrapper = mount(UsuariosView)
    await flushPromises()

    expect(wrapper.find('[data-test="role-filter"]').exists()).toBe(true)
    expect(api.list).toHaveBeenCalledWith({ q: '', page: 1, limit: 10 })
    expect(wrapper.text()).toContain('Juan Pérez')
  })

  it('el bodeguero solo pide clientes y no ve botones de cambio', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Luis', rol: 'bodeguero' })

    const wrapper = mount(UsuariosView)
    await flushPromises()

    expect(api.list).toHaveBeenCalledWith({ q: '', page: 1, limit: 10, rol: 'cliente' })
    expect(wrapper.find('[data-test="role-filter"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="create"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="edit"]').exists()).toBe(false)
    // El filtro sigue por cliente, pero ya no mostramos el cartel explicativo.
    expect(wrapper.text()).not.toContain('solo usuarios con rol cliente')
  })

  it('muestra la ficha completa del usuario al abrir el formulario como admin', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    expect(wrapper.find('[data-test="field-numero_documento"]').exists()).toBe(true)

    await wrapper.find('[data-test="field-rol_id"]').setValue('3')

    expect(wrapper.find('[data-test="field-tipo_documento"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="field-numero_documento"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="field-telefono"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="field-direccion"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="field-ciudad"]').exists()).toBe(true)
    const tipos = wrapper
      .findAll('[data-test="field-tipo_documento"] option')
      .map((option) => option.text())
    expect(tipos).toEqual(['CC', 'NIT', 'CE', 'PA'])
  })

  it('crea un cliente sin exigir los datos opcionales', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-nombre"]').setValue('Pedro')
    await wrapper.find('[data-test="field-correo"]').setValue('pedro@cliente.com')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Clave123*')
    await wrapper.find('[data-test="field-rol_id"]').setValue('3')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.create).toHaveBeenCalledWith({
      nombre: 'Pedro',
      correo: 'pedro@cliente.com',
      contrasena: 'Clave123*',
      rol_id: 3,
    })
  })

  it('crea un usuario admin enviando rol_id como número', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-nombre"]').setValue(' Laura ')
    await wrapper.find('[data-test="field-correo"]').setValue('laura@entrega.com')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Clave123*')
    await wrapper.find('[data-test="field-rol_id"]').setValue('1')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.create).toHaveBeenCalledWith({
      nombre: 'Laura',
      correo: 'laura@entrega.com',
      contrasena: 'Clave123*',
      rol_id: 1,
    })
  })

  it('crear un usuario con rol personalizado no envía empresa ni bodega', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    roles.list.mockResolvedValue({
      data: [
        { id: 1, nombre: 'admin' },
        { id: 8, nombre: 'auditor' },
        { id: 3, nombre: 'cliente' },
      ],
      total: 3,
      page: 1,
      limit: 100,
    })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-nombre"]').setValue('Audi')
    await wrapper.find('[data-test="field-correo"]').setValue('audi@entrega.com')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Clave123*')
    await wrapper.find('[data-test="field-rol_id"]').setValue('8')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.create).toHaveBeenCalledTimes(1)
    const payload = api.create.mock.calls[0][0]
    expect(payload.rol_id).toBe(8)
    expect(payload).not.toHaveProperty('empresa_id')
    expect(payload).not.toHaveProperty('bodega_id')
  })

  it('edita sin volver a pedir la contraseña', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    // El usuario admin no se puede editar: el único botón es el del cliente.
    await wrapper.find('[data-test="edit"]').trigger('click')
    await wrapper.find('[data-test="field-nombre"]').setValue('Juan Actualizado')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.update).toHaveBeenCalledWith(3, { nombre: 'Juan Actualizado' })
  })

  it('descarta guiones y letras del documento y del teléfono mientras se escribe', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-nombre"]').setValue('Pedro')
    await wrapper.find('[data-test="field-correo"]').setValue('pedro@cliente.com')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Clave123*')
    await wrapper.find('[data-test="field-rol_id"]').setValue('3')
    await wrapper.find('[data-test="field-tipo_documento"]').setValue('CC')
    await wrapper.find('[data-test="field-numero_documento"]').setValue('1020-304050')
    await wrapper.find('[data-test="field-telefono"]').setValue('300-1234')

    // Los caracteres que no van se descartaron al instante.
    expect(wrapper.find('[data-test="field-numero_documento"]').element.value).toBe('1020304050')
    expect(wrapper.find('[data-test="field-telefono"]').element.value).toBe('3001234')

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({
        numero_documento: '1020304050',
        telefono: '3001234',
      }),
    )
  })

  it('el pasaporte descarta símbolos pero conserva letras y números', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-nombre"]').setValue('Rita')
    await wrapper.find('[data-test="field-correo"]').setValue('rita@cliente.com')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Clave123*')
    await wrapper.find('[data-test="field-rol_id"]').setValue('3')
    await wrapper.find('[data-test="field-tipo_documento"]').setValue('PA')
    await wrapper.find('[data-test="field-numero_documento"]').setValue('AB-123')

    expect(wrapper.find('[data-test="field-numero_documento"]').element.value).toBe('AB123')

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({ tipo_documento: 'PA', numero_documento: 'AB123' }),
    )
  })

  it('NIT, CE y PA admiten letras y números en el documento', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-nombre"]').setValue('Rita')
    await wrapper.find('[data-test="field-correo"]').setValue('rita@cliente.com')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Clave123*')
    await wrapper.find('[data-test="field-rol_id"]').setValue('3')

    for (const tipo of ['NIT', 'CE', 'PA']) {
      await wrapper.find('[data-test="field-tipo_documento"]').setValue(tipo)
      await wrapper.find('[data-test="field-numero_documento"]').setValue('AB-123')
      expect(wrapper.find('[data-test="field-numero_documento"]').element.value).toBe('AB123')
    }
  })

  it('muestra pistas de qué escribir en cada campo antes de equivocarse', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-rol_id"]').setValue('3')
    await wrapper.find('[data-test="field-tipo_documento"]').setValue('CC')

    expect(wrapper.find('[data-test="hint-correo"]').text()).toBe('Ej. nombre@empresa.com.')
    expect(wrapper.find('[data-test="hint-contrasena"]').text()).toBe('Mínimo 8 caracteres.')
    expect(wrapper.find('[data-test="hint-numero_documento"]').text()).toBe(
      'Solo números, sin puntos ni guiones.',
    )
    expect(wrapper.find('[data-test="hint-telefono"]').text()).toBe('Solo números, entre 7 y 15.')
  })

  it('rechaza un teléfono de menos de 7 dígitos', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-nombre"]').setValue('Pedro')
    await wrapper.find('[data-test="field-correo"]').setValue('pedro@cliente.com')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Clave123*')
    await wrapper.find('[data-test="field-rol_id"]').setValue('3')
    await wrapper.find('[data-test="field-telefono"]').setValue('123456')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('[data-test="error-telefono"]').text()).toBe('Solo dígitos: entre 7 y 15.')
    expect(api.create).not.toHaveBeenCalled()
  })

  it('rechaza un correo mal escrito y explica qué debe contener', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    await wrapper.find('[data-test="create"]').trigger('click')
    await wrapper.find('[data-test="field-nombre"]').setValue('Pedro')
    await wrapper.find('[data-test="field-correo"]').setValue('pedro-sin-arroba')
    await wrapper.find('[data-test="field-contrasena"]').setValue('Clave123*')
    await wrapper.find('[data-test="field-rol_id"]').setValue('3')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('[data-test="error-correo"]').text()).toBe(
      'Escribe un correo válido, como nombre@empresa.com.',
    )
    expect(api.create).not.toHaveBeenCalled()

    await wrapper.find('[data-test="field-correo"]').setValue('pedro@cliente.com')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.create).toHaveBeenCalledWith(
      expect.objectContaining({ correo: 'pedro@cliente.com' }),
    )
  })

  it('no se puede editar ni eliminar al usuario admin; a los demás sí', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Ana', rol: 'admin' })
    const wrapper = mount(UsuariosView)
    await flushPromises()

    const filas = wrapper.findAll('tbody tr')
    const filaAdmin = filas.find((fila) => fila.text().includes('ana@entrega.com'))
    const filaCliente = filas.find((fila) => fila.text().includes('juan@cliente.com'))

    // Sin botón Editar en el admin → no llega al modal con Eliminar.
    expect(filaAdmin.find('[data-test="edit"]').exists()).toBe(false)
    expect(filaCliente.find('[data-test="edit"]').exists()).toBe(true)

    await filaCliente.find('[data-test="edit"]').trigger('click')
    expect(wrapper.find('[data-test="modal-delete"]').exists()).toBe(true)
  })
})
