import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const api = vi.hoisted(() => ({
  get: vi.fn(),
  update: vi.fn(),
  cambiarContrasena: vi.fn(),
}))

vi.mock('../src/modules/empresas/api/empresas', () => ({ default: api }))

import MiEmpresaView from '../src/modules/empresas/views/MiEmpresaView.vue'
import { useAuthStore } from '../src/modules/auth/store/auth'

const EMPRESA = {
  id: 1,
  razon_social: 'Distribuidora Andina S.A.S.',
  nit: '900123456-1',
  correo: 'empresa@entrega.com',
  telefono: '3001234567',
  direccion: 'Calle 10 # 20-30',
  representante: 'Ana Torres',
  estado: 'activa',
  fecha_registro: '2026-11-10T09:00:00',
}

describe('MiEmpresaView — la empresa edita su propio perfil', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
    useAuthStore().saveSession('token-123', {
      nombre: 'Distribuidora Andina',
      rol: 'empresa',
      empresa: { id: 1, razon_social: 'Distribuidora Andina S.A.S.', estado: 'activa' },
    })
    api.get.mockResolvedValue(EMPRESA)
    api.update.mockResolvedValue({ id: 1 })
  })

  it('muestra los datos de la propia empresa y el NIT sin editar', async () => {
    const wrapper = mount(MiEmpresaView)
    await flushPromises()

    expect(api.get).toHaveBeenCalledWith(1)
    expect(wrapper.find('[data-test="mi-empresa-perfil"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Distribuidora Andina S.A.S.')
    expect(wrapper.text()).toContain('900123456-1')
    expect(wrapper.text()).toContain('Ana Torres')
  })

  it('guarda los cambios con PUT /empresas/{id} y actualiza la sesión', async () => {
    const wrapper = mount(MiEmpresaView)
    await flushPromises()

    await wrapper.find('[data-test="editar-empresa"]').trigger('click')
    expect(wrapper.find('[data-test="modal"]').exists()).toBe(true)

    await wrapper.find('[data-test="field-representante"]').setValue('Laura Gómez')
    await wrapper.find('[data-test="field-telefono"]').setValue('3101112233')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ representante: 'Laura Gómez', telefono: '3101112233' }),
    )
    expect(wrapper.text()).toContain('Datos guardados')
    // La razón social actualizada se refleja en la sesión (layout).
    expect(useAuthStore().user.empresa.representante).toBe('Laura Gómez')
  })

  it('sin empresa asociada avisa y no rompe la pantalla', async () => {
    useAuthStore().saveSession('token-123', { nombre: 'Sin empresa', rol: 'empresa' })

    const wrapper = mount(MiEmpresaView)
    await flushPromises()

    expect(wrapper.find('[data-test="mi-empresa-perfil"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('no tiene una empresa asociada')
    expect(api.get).not.toHaveBeenCalled()
  })

  it('si el backend no entrega los datos, el botón de editar queda deshabilitado', async () => {
    api.get.mockRejectedValue(new Error('No tiene permiso para esta acción'))

    const wrapper = mount(MiEmpresaView)
    await flushPromises()

    expect(wrapper.find('[data-test="mi-empresa-incompleta"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="editar-empresa"]').attributes('disabled')).toBeDefined()
  })

  it('permite a la empresa cambiar su propia contraseña', async () => {
    api.cambiarContrasena.mockResolvedValue({ detail: 'Contraseña actualizada correctamente' })
    const wrapper = mount(MiEmpresaView)
    await flushPromises()

    await wrapper.find('[data-test="cambiar-contrasena-empresa"]').trigger('click')
    await wrapper.find('[data-test="field-contrasena_actual"]').setValue('Empresa123*')
    await wrapper.find('[data-test="field-contrasena_nueva"]').setValue('NuevaClave123*')
    await wrapper.find('[data-test="field-confirmar"]').setValue('NuevaClave123*')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(api.cambiarContrasena).toHaveBeenCalledWith(1, {
      contrasena_actual: 'Empresa123*',
      contrasena_nueva: 'NuevaClave123*',
    })
    expect(wrapper.text()).toContain('Contraseña actualizada correctamente.')
  })
})
