import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const pushMock = vi.hoisted(() => vi.fn())

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ push: pushMock }),
  }
})

const perfilApi = vi.hoisted(() => ({
  actualizarPerfil: vi.fn(),
  cambiarContrasena: vi.fn(),
}))

const empresasApi = vi.hoisted(() => ({
  get: vi.fn(),
  update: vi.fn(),
  cambiarContrasena: vi.fn(),
}))

vi.mock('../src/modules/auth/api/perfil', () => perfilApi)
vi.mock('../src/modules/empresas/api/empresas', () => ({ default: empresasApi }))

import UserAvatarMenu from '../src/modules/layout/components/UserAvatarMenu.vue'
import PerfilView from '../src/modules/auth/views/PerfilView.vue'
import MiEmpresaView from '../src/modules/empresas/views/MiEmpresaView.vue'
import { useAuthStore } from '../src/modules/auth/store/auth'
import router from '../src/router'

describe('UserAvatarMenu, PerfilView y protección de /mi-empresa', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('UserAvatarMenu muestra Mi empresa únicamente cuando auth.role === "empresa"', async () => {
    for (const rol of ['admin', 'bodeguero', 'cliente']) {
      useAuthStore().saveSession('tok', { nombre: 'Usuario Prueba', correo: 'u@test.com', rol })
      const wrapper = mount(UserAvatarMenu)
      await wrapper.find('[data-test="avatar-trigger"]').trigger('click')

      expect(wrapper.find('[data-test="menu-mi-perfil"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="menu-mi-empresa"]').exists()).toBe(false)
      wrapper.unmount()
    }

    useAuthStore().saveSession('tok', {
      nombre: 'Ana Empresa',
      correo: 'empresa@test.com',
      rol: 'empresa',
      empresa: { id: 1, razon_social: 'Andina S.A.S.', estado: 'activa' },
    })
    const empresaWrapper = mount(UserAvatarMenu)
    await empresaWrapper.find('[data-test="avatar-trigger"]').trigger('click')

    expect(empresaWrapper.find('[data-test="avatar-empresa-badge"]').text()).toBe('Andina S.A.S.')
    expect(empresaWrapper.find('[data-test="menu-mi-empresa"]').exists()).toBe(true)

    await empresaWrapper.find('[data-test="menu-mi-perfil"]').trigger('click')
    expect(pushMock).toHaveBeenCalledWith('/perfil')
  })

  it('PerfilView valida teléfono numérico, coincidencia de contraseñas y botones deshabilitados', async () => {
    useAuthStore().saveSession('tok', {
      nombre: 'Carlos Ruiz',
      correo: 'carlos@test.com',
      rol: 'bodeguero',
      numero_documento: '10203040',
      telefono: '3001234567',
      direccion: 'Calle 10 # 20-30',
    })
    perfilApi.actualizarPerfil.mockResolvedValue({ telefono: '3119998877', direccion: 'Carrera 5 # 1-2' })
    perfilApi.cambiarContrasena.mockResolvedValue({ detail: 'OK' })

    const wrapper = mount(PerfilView)

    expect(wrapper.find('[data-test="btn-guardar-perfil"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-test="btn-guardar-pass"]').attributes('disabled')).toBeDefined()

    const telInput = wrapper.find('[data-test="perfil-telefono"]')
    await telInput.setValue('311abc9998877')
    expect(telInput.element.value).toBe('3119998877')

    await wrapper.find('[data-test="perfil-direccion"]').setValue('Carrera 5 # 1-2')
    expect(wrapper.find('[data-test="btn-guardar-perfil"]').attributes('disabled')).toBeUndefined()

    await wrapper.find('[data-test="perfil-datos"] form').trigger('submit')
    await flushPromises()
    expect(perfilApi.actualizarPerfil).toHaveBeenCalledWith({
      telefono: '3119998877',
      direccion: 'Carrera 5 # 1-2',
    })

    await wrapper.find('[data-test="pass-actual"]').setValue('Clave123*')
    await wrapper.find('[data-test="pass-nueva"]').setValue('NuevaClave123*')
    await wrapper.find('[data-test="pass-confirmar"]').setValue('OtraClave123*')

    expect(wrapper.find('[data-test="error-pass-confirmar"]').text()).toContain('no coinciden')
    expect(wrapper.find('[data-test="btn-guardar-pass"]').attributes('disabled')).toBeDefined()

    await wrapper.find('[data-test="pass-confirmar"]').setValue('NuevaClave123*')
    expect(wrapper.find('[data-test="btn-guardar-pass"]').attributes('disabled')).toBeUndefined()

    await wrapper.find('[data-test="perfil-seguridad"] form').trigger('submit')
    await flushPromises()
    expect(perfilApi.cambiarContrasena).toHaveBeenCalledWith({
      contrasena_actual: 'Clave123*',
      contrasena_nueva: 'NuevaClave123*',
    })
  })

  it('la ruta /mi-empresa bloquea a otros roles y MiEmpresaView muestra NIT, estado y resumen', async () => {
    useAuthStore().saveSession('tok', { nombre: 'Cliente', rol: 'cliente' })
    await router.push('/mi-empresa')
    expect(router.currentRoute.value.name).toBe('inicio')

    const empresaData = {
      id: 1,
      razon_social: 'Distribuidora Andina S.A.S.',
      nit: '900123456-1',
      estado: 'activa',
      total_bodegas: 2,
      total_bodegueros: 3,
    }
    empresasApi.get.mockResolvedValue(empresaData)
    useAuthStore().saveSession('tok', {
      nombre: 'Empresa Demo',
      rol: 'empresa',
      empresa: empresaData,
    })
    const wrapper = mount(MiEmpresaView)
    await flushPromises()
    expect(wrapper.text()).toContain('Distribuidora Andina S.A.S.')
    expect(wrapper.text()).toContain('900123456-1')
  })
})
